using System.Globalization;
using System.Text.RegularExpressions;
using Microsoft.EntityFrameworkCore;
using Tower.Server.Enums;
using Tower.Server.Models.Arkheron;
using Tower.Server.Models.Entities;
using Tower.Server.Utilities;

namespace Tower.Server.Utilities.Cache;

/// <summary>
/// Records a build of the Arkheron API as a patch. An eternal, item or ability gets a version only if the build changed it,
/// and what the API doesn't have carries over from its previous version: damage text, upgrade effects, eternal titles
/// and lore, and whether each is in the game. Glossary definitions are never changed.
/// </summary>
public partial class ArkheronImporter(TowerDbContext db, ArkheronClient arkheron, ILogger<ArkheronImporter> logger)
{
    // The parts of an ability's version that come from the API, plus the text each level carries between versions.
    private sealed record AbilitySnapshot(string Name, string Description, string IconPath, List<MechanicUnlock> Mechanics, List<LevelSnapshot> Levels);

    private sealed record MechanicUnlock(string Name, short UnlockedAtLevel);

    private sealed record LevelSnapshot(short Level, string? DamageText, string? UpgradeEffect, List<StatValue> Stats);

    private sealed record StatValue(string Name, decimal Value);

    private sealed record CurrentAbility(int AbilityId, AbilitySnapshot Snapshot);

    private sealed record SetBonus(string Name, string Description);

    /// <summary>One build's import: the database's current state, and the versions the build adds to it.</summary>
    private sealed class Build(TowerDbContext db, Patch patch, ILogger logger)
    {
        // Ignoring case, as the API writes Aoe and Damage Over Time for the glossary's AoE and Damage over Time.
        private readonly Dictionary<string, Mechanic> _mechanics = new(StringComparer.OrdinalIgnoreCase);
        private readonly Dictionary<string, Stat> _stats = new(StringComparer.OrdinalIgnoreCase);
        private readonly HashSet<string> _eternalSlugs = [];
        private readonly HashSet<string> _itemSlugs = [];
        private readonly HashSet<int> _eternalsInBuild = [];
        private readonly HashSet<string> _itemsInBuild = new(StringComparer.OrdinalIgnoreCase);
        private readonly List<string> _added = [];
        private readonly List<string> _droppedAbilities = [];
        private Dictionary<int, Eternal> _eternals = new();
        private Dictionary<int, EternalVersion> _eternalVersions = new();
        private Dictionary<string, Item> _items = new();
        private Dictionary<int, ItemVersion> _itemVersions = new();
        private ILookup<int, ItemAbility> _itemAbilities = Array.Empty<ItemAbility>().ToLookup(link => link.ItemId);
        private Dictionary<int, AbilitySnapshot> _abilities = new();
        private int _eternalVersionCount;
        private int _itemVersionCount;
        private int _abilityVersionCount;

        /// <summary>Loads what the build is compared against: the glossary, and each eternal, item and ability as of the latest patch.</summary>
        public async Task LoadAsync(CancellationToken cancellationToken)
        {
            // Tracked, so new ability versions can point at them.
            foreach (Mechanic mechanic in await db.Mechanics.ToListAsync(cancellationToken))
            {
                _mechanics.TryAdd(mechanic.Name, mechanic);
            }

            foreach (Stat stat in await db.Stats.ToListAsync(cancellationToken))
            {
                _stats.TryAdd(stat.Name, stat);
            }

            _eternals = await db.Eternals.AsNoTracking().ToDictionaryAsync(eternal => eternal.Id, cancellationToken);
            _eternalVersions = await db.LatestEternalVersions.AsNoTracking()
                .Select(latest => latest.Version)
                .ToDictionaryAsync(version => version.EternalId, cancellationToken);
            _items = await db.Items.AsNoTracking().ToDictionaryAsync(item => item.GameIdentifier, StringComparer.OrdinalIgnoreCase, cancellationToken);
            _itemVersions = await db.LatestItemVersions.AsNoTracking()
                .Select(latest => latest.Version)
                .ToDictionaryAsync(version => version.ItemId, cancellationToken);
            _itemAbilities = (await db.ItemAbilities.AsNoTracking().ToListAsync(cancellationToken)).ToLookup(link => link.ItemId);
            _abilities = await db.LatestAbilityVersions.AsNoTracking()
                .Select(latest => new CurrentAbility(latest.AbilityId, new AbilitySnapshot(
                    latest.Version.Name,
                    latest.Version.Description,
                    latest.Version.IconPath,
                    latest.Version.Mechanics.Select(mechanic => new MechanicUnlock(mechanic.Mechanic.Name, mechanic.UnlockedAtLevel)).ToList(),
                    latest.Version.Levels.OrderBy(level => level.Level)
                        .Select(level => new LevelSnapshot(
                            level.Level,
                            level.DamageText,
                            level.UpgradeEffect,
                            level.Stats.Select(stat => new StatValue(stat.Stat.Name, stat.Value)).ToList()))
                        .ToList())))
                .AsSplitQuery()
                .ToDictionaryAsync(current => current.AbilityId, current => current.Snapshot, cancellationToken);

            _eternalSlugs.UnionWith(_eternals.Values.Select(eternal => eternal.Slug));
            _itemSlugs.UnionWith(_items.Values.Select(item => item.Slug));
        }

        /// <summary>
        /// Adds a version of each eternal the build changed, and adds eternals new to it.
        /// The API names each eternal by its E number (E04), which becomes its Id.
        /// </summary>
        public void ImportEternals(List<ArkheronEternal> eternals)
        {
            foreach (ArkheronEternal upstream in eternals)
            {
                Match number = EternalNumber().Match(upstream.Name);
                if (!number.Success)
                {
                    throw new InvalidOperationException($"The eternal {upstream.DisplayName} is named {upstream.Name}, not an E number.");
                }

                int id = int.Parse(number.Groups["number"].Value, CultureInfo.InvariantCulture);
                SetBonus bonus = SplitSetBonus(upstream.SetBonuses);
                EternalVersion version = new()
                {
                    Patch = patch,
                    Name = Clean(upstream.DisplayName),
                    Title = "",
                    Description = "",
                    IconPath = upstream.Icon,
                    SetBonusName = bonus.Name,
                    SetBonusDescription = bonus.Description,
                };
                AbilitySnapshot ability = ToSnapshot([upstream.Ability]);
                _eternalsInBuild.Add(id);

                if (_eternals.TryGetValue(id, out Eternal? eternal))
                {
                    EternalVersion? latest = _eternalVersions.GetValueOrDefault(id);
                    if (latest is null
                        || latest.Name != version.Name
                        || latest.IconPath != version.IconPath
                        || latest.SetBonusName != version.SetBonusName
                        || latest.SetBonusDescription != version.SetBonusDescription)
                    {
                        version.EternalId = id;
                        version.Title = latest?.Title ?? "";
                        version.Description = latest?.Description ?? "";
                        version.IsActive = latest?.IsActive ?? false;
                        db.EternalVersions.Add(version);
                        _eternalVersionCount++;
                    }

                    UpdateAbility(eternal.AbilityId, ability);
                }
                else
                {
                    Eternal added = new()
                    {
                        Id = id,
                        Slug = UniqueSlug(version.Name, _eternalSlugs),
                        Ability = new Ability { Versions = [NewAbilityVersion(ability, null)] },
                        Versions = [version],
                    };
                    db.Eternals.Add(added);
                    _eternals.Add(id, added);
                    _eternalVersionCount++;
                    _added.Add($"the eternal {version.Name}");
                }
            }
        }

        /// <summary>
        /// Adds a version of each item the build changed, and adds items new to it. The API lists each level of an item
        /// as its own entry (item_E01_blade_lvl1 to _lvl3), so those are grouped back into one item first.
        /// Bundles (identifiers ending in _bundle) are skipped.
        /// </summary>
        public void ImportItems(List<ArkheronItem> items)
        {
            foreach (IGrouping<string, ArkheronItem> group in items.GroupBy(item => ItemLevel().Match(item.Identifier).Groups["identifier"].Value, StringComparer.OrdinalIgnoreCase))
            {
                // Bundles are the same consumables sold in packs, so they're not kept.
                if (group.Key.EndsWith("_bundle", StringComparison.OrdinalIgnoreCase))
                {
                    continue;
                }

                List<ArkheronItem> levels = group.OrderBy(LevelOf).ToList();
                if (levels.Count > 3 || !levels.Select(LevelOf).SequenceEqual(Enumerable.Range(1, levels.Count)))
                {
                    throw new InvalidOperationException($"The item {group.Key} doesn't have levels 1 to {levels.Count}.");
                }

                ArkheronItem first = levels[0];
                if (!Enum.TryParse(first.CategoryName, out ItemSlot slot) || !Enum.IsDefined(slot) || slot == ItemSlot.Anchor)
                {
                    throw new InvalidOperationException($"The item {group.Key} is a {first.CategoryName}, which isn't an item slot.");
                }

                int abilityCount = first.Abilities.Count;
                if (abilityCount > 2 || levels.Any(level => level.Abilities.Count != abilityCount))
                {
                    throw new InvalidOperationException($"The item {group.Key} has more than two abilities, or a different number at each level.");
                }

                ItemVersion version = new()
                {
                    Patch = patch,
                    Name = Clean(first.DisplayName),
                    Description = CleanOrNull(first.DisplayDescription),
                    Lore = CleanOrNull(first.ItemLore),
                    IconPath = first.Icon,
                    MaxStackCount = first.MaxStackCount,
                };
                List<AbilitySnapshot> abilities = Enumerable.Range(0, abilityCount)
                    .Select(index => ToSnapshot(levels.Select(level => level.Abilities[index]).ToList()))
                    .ToList();

                ImportItem(group.Key, slot, EternalIdOf(group.Key), version, abilities);
            }
        }

        /// <summary>Imports anchors, which the API lists as meta abilities rather than items. They have no levels or abilities.</summary>
        public void ImportAnchors(List<ArkheronMetaAbility> anchors)
        {
            foreach (ArkheronMetaAbility anchor in anchors)
            {
                ItemVersion version = new()
                {
                    Patch = patch,
                    Name = Clean(anchor.DisplayName),
                    Description = CleanOrNull(anchor.Description),
                    IconPath = anchor.Icon,
                };

                ImportItem(anchor.Identifier, ItemSlot.Anchor, null, version, []);
            }
        }

        /// <summary>Logs what the import wrote, and warns about anything the build added, which needs curating, or dropped.</summary>
        public void LogSummary()
        {
            logger.LogInformation(
                "Imported Arkheron build {Version}, with {EternalVersions} eternal, {ItemVersions} item and {AbilityVersions} ability versions.",
                patch.Version,
                _eternalVersionCount,
                _itemVersionCount,
                _abilityVersionCount);

            if (_added.Count > 0)
            {
                logger.LogWarning(
                    "Build {Version} added {Added}. They're out of the game until marked otherwise, and need what the API doesn't have, such as damage text.",
                    patch.Version,
                    string.Join(", ", _added));
            }

            List<string> missing = _eternals.Values.Where(eternal => !_eternalsInBuild.Contains(eternal.Id)).Select(eternal => eternal.Slug)
                .Concat(_items.Keys.Where(identifier => !_itemsInBuild.Contains(identifier)))
                .Concat(_droppedAbilities)
                .ToList();

            if (missing.Count > 0)
            {
                logger.LogWarning("Build {Version} no longer has {Missing}. They were left as they were.", patch.Version, string.Join(", ", missing));
            }
        }

        /// <summary>
        /// Reads the level from an item's identifier: item_E01_blade_lvl2 is level 2.
        /// An identifier with no _lvl suffix, such as a consumable's, is a one-level item.
        /// </summary>
        private static int LevelOf(ArkheronItem item)
        {
            Group level = ItemLevel().Match(item.Identifier).Groups["level"];
            return level.Success ? int.Parse(level.Value, CultureInfo.InvariantCulture) : 1;
        }

        /// <summary>
        /// Reads the eternal an item belongs to from its identifier: item_E01_blade belongs to eternal 1.
        /// Returns null for shared items (E00) and for identifiers with no E number, such as consumables.
        /// </summary>
        private int? EternalIdOf(string identifier)
        {
            Match match = ItemEternal().Match(identifier);
            int number = match.Success ? int.Parse(match.Groups["number"].Value, CultureInfo.InvariantCulture) : 0;
            if (number == 0)
            {
                return null;
            }

            if (!_eternals.ContainsKey(number))
            {
                throw new InvalidOperationException($"The item {identifier} belongs to E{number:00}, which isn't an eternal.");
            }

            return number;
        }

        /// <summary>Makes a slug from the name and claims it, adding -2, -3 and so on when it's already taken.</summary>
        private static string UniqueSlug(string name, HashSet<string> taken)
        {
            string slug = ToSlug(name);
            string unique = slug;
            for (int suffix = 2; !taken.Add(unique); suffix++)
            {
                unique = $"{slug}-{suffix}";
            }

            return unique;
        }

        /// <summary>
        /// Adds the item if it's new. Otherwise adds a version of the item, or of its abilities, for whatever the build changed.
        /// Shared by items and anchors.
        /// </summary>
        private void ImportItem(string identifier, ItemSlot slot, int? eternalId, ItemVersion version, List<AbilitySnapshot> abilities)
        {
            _itemsInBuild.Add(identifier);
            if (!_items.TryGetValue(identifier, out Item? item))
            {
                db.Items.Add(new Item
                {
                    Slug = UniqueSlug(version.Name, _itemSlugs),
                    GameIdentifier = identifier,
                    Slot = slot,
                    EternalId = eternalId,
                    Versions = [version],
                    Abilities = abilities.Select((ability, index) => new ItemAbility
                    {
                        IsSecondary = index == 1,
                        Ability = new Ability { Versions = [NewAbilityVersion(ability, null)] },
                    }).ToList(),
                });
                _itemVersionCount++;
                _added.Add($"the item {version.Name}");
                return;
            }

            ItemVersion? latest = _itemVersions.GetValueOrDefault(item.Id);
            if (latest is null
                || latest.Name != version.Name
                || latest.Description != version.Description
                || latest.Lore != version.Lore
                || latest.IconPath != version.IconPath
                || latest.MaxStackCount != version.MaxStackCount)
            {
                version.ItemId = item.Id;
                version.IsActive = latest?.IsActive ?? false;
                db.ItemVersions.Add(version);
                _itemVersionCount++;
            }

            for (int index = 0; index < abilities.Count; index++)
            {
                bool isSecondary = index == 1;
                ItemAbility? link = _itemAbilities[item.Id].FirstOrDefault(existing => existing.IsSecondary == isSecondary);
                if (link is null)
                {
                    db.ItemAbilities.Add(new ItemAbility
                    {
                        ItemId = item.Id,
                        IsSecondary = isSecondary,
                        Ability = new Ability { Versions = [NewAbilityVersion(abilities[index], null)] },
                    });
                }
                else
                {
                    UpdateAbility(link.AbilityId, abilities[index]);
                }
            }

            // An ability the item no longer has stays on it, like anything else the build drops, so it's warned about for curating.
            foreach (ItemAbility dropped in _itemAbilities[item.Id].Where(link => (link.IsSecondary ? 1 : 0) >= abilities.Count))
            {
                string name = _abilities.GetValueOrDefault(dropped.AbilityId)?.Name ?? $"ability {dropped.AbilityId}";
                _droppedAbilities.Add($"{name} on {identifier}");
            }
        }

        /// <summary>Adds a version of the ability if the build changed what the API says about it.</summary>
        private void UpdateAbility(int abilityId, AbilitySnapshot upstream)
        {
            AbilitySnapshot? current = _abilities.GetValueOrDefault(abilityId);
            if (current is not null
                && current.Name == upstream.Name
                && current.Description == upstream.Description
                && current.IconPath == upstream.IconPath
                && current.Mechanics.ToHashSet().SetEquals(upstream.Mechanics)
                && current.Levels.Select(level => level.Level).SequenceEqual(upstream.Levels.Select(level => level.Level))
                && current.Levels.Zip(upstream.Levels).All(pair => pair.First.Stats.ToHashSet().SetEquals(pair.Second.Stats)))
            {
                return;
            }

            AbilityVersion version = NewAbilityVersion(upstream, current);
            version.AbilityId = abilityId;
            db.AbilityVersions.Add(version);
        }

        /// <summary>
        /// Builds an ability version from the API's snapshot. The API has no damage text or upgrade effects,
        /// so each level keeps those from the same level of the previous version.
        /// </summary>
        private AbilityVersion NewAbilityVersion(AbilitySnapshot upstream, AbilitySnapshot? previous)
        {
            _abilityVersionCount++;
            return new AbilityVersion
            {
                Patch = patch,
                Name = upstream.Name,
                Description = upstream.Description,
                IconPath = upstream.IconPath,
                Mechanics = upstream.Mechanics
                    .Select(mechanic => new AbilityMechanic { Mechanic = _mechanics[mechanic.Name], UnlockedAtLevel = mechanic.UnlockedAtLevel })
                    .ToList(),
                Levels = upstream.Levels.Select(level =>
                {
                    LevelSnapshot? before = previous?.Levels.FirstOrDefault(earlier => earlier.Level == level.Level);
                    return new AbilityLevel
                    {
                        Level = level.Level,
                        DamageText = before?.DamageText,
                        UpgradeEffect = before?.UpgradeEffect,
                        Stats = level.Stats.Select(stat => new AbilityStat { Stat = _stats[stat.Name], Value = stat.Value }).ToList(),
                    };
                }).ToList(),
            };
        }

        /// <summary>
        /// Turns the API's ability into a snapshot to compare against the current version. Takes one entry per level:
        /// an item's ability from each of its _lvl entries, or an eternal's only one. Each mechanic is recorded once,
        /// at the lowest level that has it.
        /// </summary>
        private AbilitySnapshot ToSnapshot(List<ArkheronAbility> levels)
        {
            Dictionary<string, short> mechanics = new(StringComparer.Ordinal);
            foreach (ArkheronMechanic mechanic in levels.SelectMany(level => level.Mechanics))
            {
                string name = MechanicFor(mechanic).Name;
                short unlockedAt = UnlockedAtLevel(mechanic.LevelMask);
                if (!mechanics.TryGetValue(name, out short earliest) || unlockedAt < earliest)
                {
                    mechanics[name] = unlockedAt;
                }
            }

            ArkheronAbility first = levels[0];
            return new AbilitySnapshot(
                Clean(first.DisplayName),
                Clean(first.DisplayDescription),
                first.Icon,
                mechanics.Select(pair => new MechanicUnlock(pair.Key, pair.Value)).ToList(),
                levels.Select((ability, index) => new LevelSnapshot((short)(index + 1), null, null, StatsAt(ability, index + 1))).ToList());
        }

        /// <summary>
        /// Collects an ability's stats at a level. The API gives cooldown, ammo, reload time and tick interval as fields
        /// of their own, so they become stats here. A zero means the ability doesn't have that stat.
        /// </summary>
        private List<StatValue> StatsAt(ArkheronAbility ability, int level)
        {
            Dictionary<string, decimal> values = new(StringComparer.Ordinal);
            void Add(string name, decimal? value)
            {
                if (value is decimal amount && amount != 0)
                {
                    // Rounded as Postgres stores numeric(8, 2), or every build would look like a change.
                    values[StatFor(name).Name] = Math.Round(amount, 2, MidpointRounding.AwayFromZero);
                }
            }

            Add("Cooldown", ability.CooldownSeconds);
            Add("Ammo", ability.Ammo);
            Add("Reload Time", ability.ReloadTime);
            Add("Tick Interval", ability.RepeatInterval);
            foreach (ArkheronStat stat in ability.Stats)
            {
                Add(stat.StatName, level switch { 1 => stat.Level1Value, 2 => stat.Level2Value, _ => stat.Level3Value });
            }

            return values.Select(pair => new StatValue(pair.Key, pair.Value)).ToList();
        }

        /// <summary>Finds the glossary's mechanic for the API's name, adding it with the API's definition if it's new.</summary>
        private Mechanic MechanicFor(ArkheronMechanic upstream)
        {
            string name = Clean(upstream.Name);
            if (!_mechanics.TryGetValue(name, out Mechanic? mechanic))
            {
                mechanic = new Mechanic { Name = name, Definition = Clean(upstream.Definition) };
                db.Mechanics.Add(mechanic);
                _mechanics.Add(name, mechanic);
                logger.LogInformation("Added {Mechanic} to the glossary, with the API's definition.", name);
            }

            return mechanic;
        }

        /// <summary>Finds the stat for the API's name, adding it with a guessed unit if it's new.</summary>
        private Stat StatFor(string upstreamName)
        {
            string name = Clean(upstreamName);
            if (!_stats.TryGetValue(name, out Stat? stat))
            {
                stat = new Stat { Name = name, Unit = GuessUnit(name) };
                db.Stats.Add(stat);
                _stats.Add(name, stat);
                logger.LogWarning("Added the stat {Stat}, measured in {Unit}. The unit is a guess from its name, so check it.", name, stat.Unit);
            }

            return stat;
        }
    }

    /// <summary>Imports the API's current build unless it's already a patch. Returns whether it imported one.</summary>
    public async Task<bool> ImportNewBuildAsync(CancellationToken cancellationToken)
    {
        ArkheronIndex index = await arkheron.GetIndexAsync(cancellationToken);
        if (await db.Patches.AnyAsync(patch => patch.Version == index.Version, cancellationToken))
        {
            return false;
        }

        ArkheronLocale locale = await arkheron.GetLocaleAsync(index.Version, cancellationToken);
        await ImportAsync(index, locale, cancellationToken);
        return true;
    }

    /// <summary>Records the build as a new patch, named after its version, in one transaction.</summary>
    public async Task ImportAsync(ArkheronIndex index, ArkheronLocale locale, CancellationToken cancellationToken)
    {
        Patch patch = new() { Version = index.Version, ReleasedOn = DateOnly.FromDateTime(index.GeneratedAtUtc.UtcDateTime) };
        db.Patches.Add(patch);

        Build build = new(db, patch, logger);
        await build.LoadAsync(cancellationToken);
        build.ImportEternals(locale.Eternals);
        build.ImportItems(locale.Items);
        build.ImportAnchors(locale.MetaAbilities);

        await db.SaveChangesAsync(cancellationToken);
        build.LogSummary();
    }

    /// <summary>Trims the stray spaces the API leaves and drops its markup, such as [keyword tag=pierce]Pierces[/keyword].</summary>
    private static string Clean(string text)
    {
        return KeywordTag().Replace(text, "").Trim();
    }

    /// <summary>Like Clean, but returns null for missing or blank text, so optional columns stay null rather than empty.</summary>
    private static string? CleanOrNull(string? text)
    {
        string cleaned = Clean(text ?? "");
        return cleaned.Length == 0 ? null : cleaned;
    }

    /// <summary>Turns a name into a URL slug: "Wrath Cleaver" becomes wrath-cleaver. Apostrophes are dropped rather than becoming hyphens.</summary>
    private static string ToSlug(string name)
    {
        return SlugSeparators().Replace(Quotes().Replace(name.ToLowerInvariant(), ""), "-").Trim('-');
    }

    /// <summary>
    /// The API doesn't give units, so a new stat's unit is guessed from the last word of its name.
    /// Unreliable but wcyd.
    /// </summary>
    private static Unit GuessUnit(string statName)
    {
        return statName.Split(' ')[^1] switch
        {
            "Cooldown" or "Duration" or "Interval" or "Time" or "Window" => Unit.Seconds,
            "Distance" or "Range" => Unit.Meters,
            "Decrease" or "Increase" or "Lifesteal" or "Mitigation" or "Percentage" or "Return" or "Shared" or "Vulnerability" => Unit.Percent,
            "Damage" or "Durability" or "Healing" or "Health" => Unit.Points,
            _ => Unit.Count,
        };
    }

    /// <summary>
    /// Converts the API's level mask to the first level that has the mechanic. Bit N stands for level N,
    /// so 14 (levels 1 to 3) gives 1 and 8 (level 3 only) gives 3.
    /// </summary>
    private static short UnlockedAtLevel(string levelMask)
    {
        int mask = int.Parse(levelMask, CultureInfo.InvariantCulture);
        for (short level = 1; level <= 3; level++)
        {
            if ((mask & (1 << level)) != 0)
            {
                return level;
            }
        }

        return 1;
    }

    /// <summary>
    /// Splits the API's set bonus, one string such as "Distant: Ranged damage increased by 25%", into its name and description.
    /// Only the first bonus is used.
    /// </summary>
    private static SetBonus SplitSetBonus(List<ArkheronSetBonus> bonuses)
    {
        string bonus = bonuses.Count > 0 ? Clean(bonuses[0].DisplayName) : "";
        int colon = bonus.IndexOf(':');
        return colon < 0 ? new SetBonus(bonus, "") : new SetBonus(bonus[..colon].Trim(), bonus[(colon + 1)..].Trim());
    }

    /// <summary>Matches the API's keyword markup: [keyword tag=pierce] and [/keyword].</summary>
    [GeneratedRegex(@"\[/?keyword[^\]]*\]")]
    private static partial Regex KeywordTag();

    /// <summary>Matches straight and curly quotes, which slugs drop.</summary>
    [GeneratedRegex("['\"’]")]
    private static partial Regex Quotes();

    /// <summary>Matches each run of characters a slug can't contain, which becomes one hyphen.</summary>
    [GeneratedRegex("[^a-z0-9]+")]
    private static partial Regex SlugSeparators();

    /// <summary>Splits item_E01_blade_lvl2 into the identifier item_E01_blade and the level 2. The level is optional.</summary>
    [GeneratedRegex(@"^(?<identifier>.+?)(?:_lvl(?<level>\d+))?$", RegexOptions.IgnoreCase)]
    private static partial Regex ItemLevel();

    /// <summary>Matches the E number that starts an item's identifier. Ignores case, as the API has item_e00_amulet_cluster.</summary>
    [GeneratedRegex(@"^item_E(?<number>\d+)_", RegexOptions.IgnoreCase)]
    private static partial Regex ItemEternal();

    /// <summary>Matches an eternal's name in the API, which is its E number, such as E04.</summary>
    [GeneratedRegex(@"^E(?<number>\d+)$")]
    private static partial Regex EternalNumber();
}
