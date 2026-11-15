using System.Globalization;
using System.Text.RegularExpressions;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage;
using Tower.Server.Enums;
using Tower.Server.Models.Arkheron;
using Tower.Server.Models.Entities;
using Tower.Server.Models.Responses;
using Tower.Server.Utilities;

namespace Tower.Server.Utilities.Cache;

/// <summary>
/// Records a build of the Arkheron API as a patch. An eternal, item or ability gets a version only if the build changed it,
/// and what the API doesn't have carries over from its previous version: eternal descriptions, titles in builds that
/// don't give one, and whether each is in the game. An item's level 3 upgrade comes from the API and every other upgrade effect carries over.
/// An ability's damage comes from the API too, except where it lists none (healing, "5 per shard"), which carries over.
/// Glossary definitions are never changed.
/// </summary>
public partial class ArkheronImporter(TowerDbContext db, ArkheronClient arkheron, ILogger<ArkheronImporter> logger)
{
    // The parts of an ability's version that come from the API, plus the text each level carries between versions.
    private sealed record AbilitySnapshot(string Name, string Description, string IconPath, List<MechanicUnlock> Mechanics, List<LevelSnapshot> Levels);

    private sealed record MechanicUnlock(string Name, short UnlockedAtLevel);

    // Attacks are null when the API lists no damage for the level.
    private sealed record LevelSnapshot(short Level, List<AttackValue>? Attacks, string? UpgradeEffect, List<StatValue> Stats);

    private sealed record StatValue(string Name, decimal Value);

    private sealed record CurrentAbility(int AbilityId, AbilitySnapshot Snapshot);

    private sealed record SetBonus(string Name, string Description);

    // Capitals that stay as written: acronyms, and the "*TEMP*" the API once put in an anchor's text.
    private static readonly HashSet<string> Capitals = ["HP", "DPS", "TEMP"];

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
                            level.Attacks.OrderBy(attack => attack.Sequence)
                                .ThenBy(attack => attack.Hit)
                                .Select(attack => new AttackValue(attack.Sequence, attack.Hit, attack.Kind, attack.Value, attack.MaxValue, attack.DurationSeconds, attack.IntervalSeconds))
                                .ToList(),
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
        /// The API identifies each eternal by its E number (eternal_E04), which becomes its Id.
        /// </summary>
        public void ImportEternals(List<ArkheronEternal> eternals)
        {
            foreach (ArkheronEternal upstream in eternals)
            {
                Match number = EternalNumber().Match(upstream.Identifier);
                if (!number.Success)
                {
                    throw new InvalidOperationException($"The eternal {upstream.DisplayName} is identified as {upstream.Identifier}, not eternal_ and an E number.");
                }

                int id = int.Parse(number.Groups["number"].Value, CultureInfo.InvariantCulture);
                SetBonus bonus = SplitSetBonus(upstream.SetBonuses);
                // Older builds have no title, so it carries over when the build doesn't give one.
                string? title = CleanOrNull(upstream.Title);
                EternalVersion version = new()
                {
                    Patch = patch,
                    Name = Clean(upstream.DisplayName),
                    Title = title ?? "",
                    Description = "",
                    IconPath = upstream.Icon,
                    SetBonusName = bonus.Name,
                    SetBonusDescription = bonus.Description,
                };
                AbilitySnapshot ability = ToSnapshot([upstream.Ability], null);
                _eternalsInBuild.Add(id);

                if (_eternals.TryGetValue(id, out Eternal? eternal))
                {
                    EternalVersion? latest = _eternalVersions.GetValueOrDefault(id);
                    if (latest is null
                        || latest.Name != version.Name
                        || (title is not null && latest.Title != title)
                        || latest.IconPath != version.IconPath
                        || latest.SetBonusName != version.SetBonusName
                        || latest.SetBonusDescription != version.SetBonusDescription)
                    {
                        version.EternalId = id;
                        version.Title = title ?? latest?.Title ?? "";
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
                        Slug = Slugs.Claim(version.Name, _eternalSlugs),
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
        /// as its own entry (item_E01_blade_lvl1 to _lvl3), so those are grouped back into one item first, by the identifier
        /// without its suffix. Bundles (identifiers ending in _bundle) are skipped.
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

                List<ArkheronItem> levels = group.OrderBy(level => level.UpgradeLevel).ToList();
                foreach (ArkheronItem level in levels)
                {
                    Group suffix = ItemLevel().Match(level.Identifier).Groups["level"];
                    if (suffix.Success ? int.Parse(suffix.Value, CultureInfo.InvariantCulture) != level.UpgradeLevel : level.UpgradeLevel != 1)
                    {
                        throw new InvalidOperationException($"The item {level.Identifier} is upgrade level {level.UpgradeLevel}, which its identifier doesn't say.");
                    }
                }

                if (levels.Count > 3 || !levels.Select(level => (int)level.UpgradeLevel).SequenceEqual(Enumerable.Range(1, levels.Count)))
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
                    Description = DescribeOrNull(first.DisplayDescription),
                    Lore = CleanOrNull(first.ItemLore),
                    IconPath = first.Icon,
                    MaxStackCount = first.MaxStackCount,
                };
                // The API gives a level 3 upgrade for the item, not for an ability.
                string? upgradeEffect = CleanOrNull(levels.FirstOrDefault(level => level.UpgradeLevel == 3)?.UpgradeInfo);
                int upgradeTarget = UpgradeTargetOf(group.Key, abilityCount);

                List<AbilitySnapshot> abilities = Enumerable.Range(0, abilityCount)
                    .Select(index => ToSnapshot(levels.Select(level => level.Abilities[index]).ToList(), index == upgradeTarget ? upgradeEffect : null))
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
                    Description = DescribeOrNull(anchor.Description),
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
                    "Build {Version} added {Added}. They're out of the game until marked otherwise, and need what the API doesn't have, such as an eternal's description.",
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
                    Slug = Slugs.Claim(version.Name, _itemSlugs),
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
                && current.Levels.Zip(upstream.Levels).All(pair => pair.First.Stats.ToHashSet().SetEquals(pair.Second.Stats))
                && current.Levels.Zip(upstream.Levels).All(pair => pair.Second.Attacks is null || SameDamage(pair.First.Attacks!, pair.Second.Attacks))
                && current.Levels.Zip(upstream.Levels).All(pair => pair.Second.UpgradeEffect is null || pair.First.UpgradeEffect == pair.Second.UpgradeEffect))
            {
                return;
            }

            AbilityVersion version = NewAbilityVersion(upstream, current);
            version.AbilityId = abilityId;
            db.AbilityVersions.Add(version);
        }

        /// <summary>
        /// Builds an ability version from the API's snapshot. A level the API lists no damage for keeps the attacks of the same
        /// level of the previous version, and its upgrade effect too unless the API gave one. Damage the API lists replaces them,
        /// except that unchanged damage keeps the previous version's layout, as the API can't tell "9 / 9 / 9" from "3×9".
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
                        Attacks = AttacksFor(level.Attacks, before?.Attacks)
                            .Select(attack => new AbilityAttack
                            {
                                Sequence = attack.Sequence,
                                Hit = attack.Hit,
                                Kind = attack.Kind,
                                Value = attack.Value,
                                MaxValue = attack.MaxValue,
                                DurationSeconds = attack.DurationSeconds,
                                IntervalSeconds = attack.IntervalSeconds,
                            })
                            .ToList(),
                        UpgradeEffect = level.UpgradeEffect ?? before?.UpgradeEffect,
                        Stats = level.Stats.Select(stat => new AbilityStat { Stat = _stats[stat.Name], Value = stat.Value }).ToList(),
                    };
                }).ToList(),
            };
        }

        /// <summary>
        /// Turns the API's ability into a snapshot to compare against the current version. Takes one entry per level:
        /// an item's ability from each of its _lvl entries, or an eternal's only one. Each mechanic is recorded once,
        /// at the lowest level that has it. The upgrade effect, if there is one, is the third level's.
        /// </summary>
        private AbilitySnapshot ToSnapshot(List<ArkheronAbility> levels, string? upgradeEffect)
        {
            Dictionary<string, short> mechanics = new(StringComparer.Ordinal);
            foreach (ArkheronMechanic mechanic in levels.SelectMany(level => level.Mechanics))
            {
                string name = MechanicFor(mechanic).Name;
                short unlockedAt = UnlockedAtLevel(mechanic);
                if (!mechanics.TryGetValue(name, out short earliest) || unlockedAt < earliest)
                {
                    mechanics[name] = unlockedAt;
                }
            }

            // Not every level repeats the interval, but the ability ticks at all of them.
            // Guard code in case API data is bad
            decimal? interval = levels.Select(level => level.RepeatInterval).FirstOrDefault(value => value > 0);
            ArkheronAbility first = levels[0];
            return new AbilitySnapshot(
                Clean(first.DisplayName),
                CooldownLine().Replace(Describe(first.DisplayDescription), ""),
                first.Icon,
                mechanics.Select(pair => new MechanicUnlock(pair.Key, pair.Value)).ToList(),
                levels.Select((ability, index) => new LevelSnapshot((short)(index + 1), AttacksOf(ability, interval), index == 2 ? upgradeEffect : null, StatsAt(ability, index + 1))).ToList());
        }

        /// <summary>
        /// Reads an ability's attacks from the API's damage values. Its attacks list says which values land together, so a
        /// combo is one sequence per swing; a ramp is one hit from its lowest value up to its highest. Charge damage ramps
        /// the first hit, and splash and damage over time follow the last sequence's hits. Returns null where the API lists
        /// no damage: healing, or a damage string such as "5 per shard".
        /// </summary>
        private static List<AttackValue>? AttacksOf(ArkheronAbility ability, decimal? interval)
        {
            if (ability.IsHealing || ability.DamageValues is not { Count: > 0 } values)
            {
                return null;
            }

            List<AttackValue> attacks = [];
            if (ability.DamageType == "Ramp")
            {
                attacks.Add(new AttackValue(1, 1, DamageKind.Direct, Round(values[0]), values.Count > 1 && values[1] > values[0] ? Round(values[1]) : null));
            }
            else
            {
                List<List<int>> sequences = ability.Attacks ?? values.Select((_, index) => new List<int> { index }).ToList();
                // A lone attack that repeats ticks at the interval for as long as its condition holds.
                bool isPeriodic = interval > 0 && sequences.Count == 1;
                for (int sequence = 0; sequence < sequences.Count; sequence++)
                {
                    for (int hit = 0; hit < sequences[sequence].Count; hit++)
                    {
                        int index = sequences[sequence][hit];
                        if (index < 0 || index >= values.Count)
                        {
                            throw new InvalidOperationException($"The ability {ability.DisplayName} has an attack using damage value {index}, but only {values.Count} are listed.");
                        }

                        attacks.Add(new AttackValue(
                            (short)(sequence + 1),
                            (short)(hit + 1),
                            isPeriodic ? DamageKind.Periodic : DamageKind.Direct,
                            Round(values[index]),
                            IntervalSeconds: isPeriodic ? Round(interval!.Value) : null));
                    }
                }
            }

            if (attacks.Count == 0)
            {
                return null;
            }

            if (ability.ChargeDamage > attacks[0].Value)
            {
                attacks[0] = attacks[0] with { MaxValue = Round(ability.ChargeDamage.Value) };
            }

            short last = attacks.Max(attack => attack.Sequence);
            short next = (short)(attacks.Where(attack => attack.Sequence == last).Max(attack => attack.Hit) + 1);
            if (ability.AreaOfEffectDamage is decimal area)
            {
                attacks.Add(new AttackValue(last, next++, DamageKind.Area, Round(area)));
            }

            if (ability.DamageOverTime is ArkheronDamageOverTime overTime)
            {
                attacks.Add(new AttackValue(last, next, DamageKind.OverTime, Round(overTime.TotalDamage), DurationSeconds: Round(overTime.DurationSeconds)));
            }

            return attacks;
        }

        /// <summary>The API's attacks for a level, or the previous version's where the API lists none or only lays the same damage out differently.</summary>
        private static List<AttackValue> AttacksFor(List<AttackValue>? upstream, List<AttackValue>? before)
        {
            if (upstream is null)
            {
                return before ?? [];
            }

            return before is not null && SameDamage(before, upstream) ? before : upstream;
        }

        /// <summary>Whether two sets of attacks deal the same damage in the same order, whichever way they group it into sequences and hits.</summary>
        private static bool SameDamage(List<AttackValue> first, List<AttackValue> second)
        {
            static IEnumerable<AttackValue> Damage(List<AttackValue> attacks)
            {
                return attacks.OrderBy(attack => attack.Sequence)
                    .ThenBy(attack => attack.Hit)
                    .Select(attack => attack with { Sequence = 0, Hit = 0 });
            }

            return Damage(first).SequenceEqual(Damage(second));
        }

        // Rounded as Postgres stores numeric(8, 2), or every build would look like a change.
        private static decimal Round(decimal value)
        {
            return Math.Round(value, 2, MidpointRounding.AwayFromZero);
        }

        /// <summary>
        /// Finds the index of the ability of an item that its level 3 upgrade belongs to. That's the secondary ability, or the only
        /// one, unless the primary already has an upgrade effect and the secondary doesn't: a few upgrades are for the primary
        /// attack, as "Dav's Darts have Homing" is, and the API doesn't say which.
        /// </summary>
        private int UpgradeTargetOf(string identifier, int abilityCount)
        {
            if (abilityCount == 1 || !_items.TryGetValue(identifier, out Item? item))
            {
                return abilityCount - 1;
            }

            List<int> upgraded = Enumerable.Range(0, abilityCount)
                .Where(index =>
                {
                    ItemAbility? link = _itemAbilities[item.Id].FirstOrDefault(existing => existing.IsSecondary == (index == 1));
                    AbilitySnapshot? current = link is null ? null : _abilities.GetValueOrDefault(link.AbilityId);
                    return current?.Levels.FirstOrDefault(level => level.Level == 3)?.UpgradeEffect is not null;
                })
                .ToList();
            return upgraded.Count == 1 ? upgraded[0] : abilityCount - 1;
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
                    values[StatFor(name).Name] = Round(amount);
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

    /// <summary>
    /// Imports the API's current build unless it's already a patch. Returns whether it imported one. Replicas that find the
    /// build together import it one at a time (<see cref="ImportLock"/>), so only the first does.
    /// </summary>
    public async Task<bool> ImportNewBuildAsync(CancellationToken cancellationToken)
    {
        ArkheronIndex index = await arkheron.GetIndexAsync(cancellationToken);
        if (await db.Patches.AnyAsync(patch => patch.Version == index.Version, cancellationToken))
        {
            return false;
        }

        ArkheronLocale locale = await arkheron.GetLocaleAsync(index.Version, cancellationToken);
        await using IDbContextTransaction? transaction = await ImportLock.TakeAsync(db, ImportLock.Arkheron, cancellationToken);
        // Another replica may have imported the build while this one waited for the lock.
        if (await db.Patches.AnyAsync(patch => patch.Version == index.Version, cancellationToken))
        {
            return false;
        }

        await ImportAsync(index, locale, cancellationToken);
        if (transaction is not null)
        {
            await transaction.CommitAsync(cancellationToken);
        }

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

    /// <summary>
    /// Clean for text people read. The API writes each keyword in capitals ("deal 30 DMG and STUN"), so they're put in plain
    /// case, with DMG spelled out, and a keyword that starts a sentence keeps its capital.
    /// </summary>
    private static string Describe(string text)
    {
        string cleaned = Clean(text);
        return CapitalWord().Replace(cleaned, match =>
        {
            if (Capitals.Contains(match.Value))
            {
                return match.Value;
            }

            string word = match.Value switch
            {
                "DMG" => "damage",
                "AOE" => "AoE",
                _ => match.Value.ToLowerInvariant(),
            };
            string before = cleaned[..match.Index];
            bool startsSentence = before.Trim().Length == 0 || before.TrimEnd()[^1] is '.' or '!' or '?' || before[before.TrimEnd().Length..].Contains('\n');
            return startsSentence ? char.ToUpperInvariant(word[0]) + word[1..] : word;
        });
    }

    /// <summary>Like Describe, but returns null for missing or blank text.</summary>
    private static string? DescribeOrNull(string? text)
    {
        string described = Describe(text ?? "");
        return described.Length == 0 ? null : described;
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
            "Decrease" or "Increase" or "Lifesteal" or "Mitigation" or "Payback" or "Percentage" or "Return" or "Shared" or "Vulnerability" => Unit.Percent,
            "Damage" or "Durability" or "Healing" or "Health" => Unit.Points,
            _ => Unit.Count,
        };
    }

    /// <summary>The first level that has the mechanic, as the API lists every level it applies at.</summary>
    private static short UnlockedAtLevel(ArkheronMechanic mechanic)
    {
        if (mechanic.Levels.Count == 0 || mechanic.Levels.Any(level => level is < 1 or > 3))
        {
            throw new InvalidOperationException($"The mechanic {mechanic.Name} applies at levels {string.Join(", ", mechanic.Levels)}, not 1 to 3.");
        }

        return mechanic.Levels.Min();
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

    /// <summary>
    /// Matches the cooldown the API adds as the last paragraph of an ability's description, such as "\n\n10s Cooldown.".
    /// It's a stat, and a level's cooldown differs from the first level's.
    /// </summary>
    [GeneratedRegex(@"(?:\r?\n){2}\d+(?:\.\d+)?s Cooldown\.$")]
    private static partial Regex CooldownLine();

    /// <summary>Matches a word written in capitals, as the API writes its keywords.</summary>
    [GeneratedRegex(@"\b[A-Z]{2,}\b")]
    private static partial Regex CapitalWord();

    /// <summary>Matches the API's keyword markup: [keyword tag=pierce] and [/keyword].</summary>
    [GeneratedRegex(@"\[/?keyword[^\]]*\]")]
    private static partial Regex KeywordTag();

    /// <summary>Splits item_E01_blade_lvl2 into the identifier item_E01_blade and the level 2. The level is optional.</summary>
    [GeneratedRegex(@"^(?<identifier>.+?)(?:_lvl(?<level>\d+))?$", RegexOptions.IgnoreCase)]
    private static partial Regex ItemLevel();

    /// <summary>Matches the E number that starts an item's identifier. Ignores case, as the API has item_e00_amulet_cluster.</summary>
    [GeneratedRegex(@"^item_E(?<number>\d+)_", RegexOptions.IgnoreCase)]
    private static partial Regex ItemEternal();

    /// <summary>Matches an eternal's identifier in the API, which ends in its E number, such as eternal_E04.</summary>
    [GeneratedRegex(@"^eternal_E(?<number>\d+)$")]
    private static partial Regex EternalNumber();
}
