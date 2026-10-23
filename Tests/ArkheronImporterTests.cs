using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Tower.Server.Enums;
using Tower.Server.Models.Arkheron;
using Tower.Server.Models.Entities;
using Tower.Server.Utilities;
using Tower.Server.Utilities.Cache;

namespace Tower.Server.Tests;

public class ArkheronImporterTests
{
    private TowerApiFactory _factory = null!;
    private IServiceScope _scope = null!;
    private TowerDbContext _db = null!;
    private ArkheronImporter _importer = null!;

    private record PatchVersions(Dictionary<string, string> Curated, Dictionary<string, string> Everything);

    private record VersionText(string Patch, string Key, string Curated, string Everything);

    [OneTimeSetUp]
    public void CreateFactory()
    {
        _factory = new TowerApiFactory();
    }

    [OneTimeTearDown]
    public void DisposeFactory()
    {
        _factory.Dispose();
    }

    // Each test runs in a transaction that's never committed. The importer shares the test's context, so it saves into it too.
    [SetUp]
    public async Task BeginTransactionAsync()
    {
        _factory.Arkheron.IsOnline = true;
        _scope = _factory.Services.CreateScope();
        _db = _scope.ServiceProvider.GetRequiredService<TowerDbContext>();
        _importer = _scope.ServiceProvider.GetRequiredService<ArkheronImporter>();
        await _db.Database.BeginTransactionAsync();
    }

    [TearDown]
    public void DisposeContext()
    {
        _db.Dispose();
        _scope.Dispose();
    }

    [Test]
    public async Task ImportNewBuild_DoesNothing_WhenTheBuildIsAlreadyAPatch()
    {
        await TestDatabase.SeedAsync(_db);
        int patches = await _db.Patches.CountAsync();

        bool imported = await _importer.ImportNewBuildAsync(CancellationToken.None);

        using (Assert.EnterMultipleScope())
        {
            Assert.That(imported, Is.False);
            Assert.That(await _db.Patches.CountAsync(), Is.EqualTo(patches));
        }
    }

    [Test]
    public async Task ImportNewBuild_ImportsEverything_IntoAnEmptyDatabase()
    {
        bool imported = await _importer.ImportNewBuildAsync(CancellationToken.None);
        _db.ChangeTracker.Clear();

        Patch patch = await _db.Patches.SingleAsync();
        AbilityMechanic twistingThorn = await _db.AbilityMechanics.AsNoTracking()
            .SingleAsync(mechanic => mechanic.AbilityVersion.Name == "Twisting Thorn" && mechanic.Mechanic.Name == "Reset on Kill");
        List<string> fireCage = await _db.AbilityMechanics.AsNoTracking()
            .Where(mechanic => mechanic.AbilityVersion.Name == "Fire Cage")
            .Select(mechanic => mechanic.Mechanic.Name)
            .ToListAsync();
        EternalVersion leodin = await _db.EternalVersions.AsNoTracking().SingleAsync(version => version.Name == "Leodin");
        Item crossbow = await _db.Items.AsNoTracking().Include(item => item.Versions).SingleAsync(item => item.GameIdentifier == "item_E04_crossbow");

        using (Assert.EnterMultipleScope())
        {
            Assert.That(imported, Is.True);
            Assert.That(patch.Version, Is.EqualTo("0.23.0"));
            Assert.That(patch.ReleasedOn, Is.EqualTo(new DateOnly(2026, 10, 7)));
            Assert.That(await _db.Eternals.CountAsync(), Is.EqualTo(12));
            Assert.That(await _db.Items.CountAsync(), Is.EqualTo(81));
            Assert.That(await _db.Abilities.CountAsync(), Is.EqualTo(110));
            Assert.That(twistingThorn.UnlockedAtLevel, Is.EqualTo(3));
            // With no glossary to match, a mechanic keeps the API's spelling.
            Assert.That(fireCage, Is.EquivalentTo(new[] { "Aoe", "Searing Damage Over Time", "Underground Attack" }));
            Assert.That((leodin.Title, leodin.SetBonusName, leodin.SetBonusDescription, leodin.IsActive), Is.EqualTo(("", "Divine", "20% Damage Reduction", false)));
            Assert.That((crossbow.Slug, crossbow.Slot, crossbow.EternalId), Is.EqualTo(("talonflight-crossbow", ItemSlot.Weapon, (int?)4)));
            Assert.That(crossbow.Versions.Single().IconPath, Is.EqualTo("icons/item_E04_crossbow_lvl1.png"));
        }
    }

    // The seed came from this build, so importing it again finds nothing new. Anything else means the importer reads
    // the API differently from the seed, and the first real import would rewrite everything.
    [Test]
    public async Task Import_WritesNoVersions_WhenTheBuildChangedNothing()
    {
        await TestDatabase.SeedAsync(_db);
        (ArkheronIndex? index, ArkheronLocale? locale) = await FakeArkheron.LoadBuildAsync();
        int mechanics = await _db.Mechanics.CountAsync();
        int stats = await _db.Stats.CountAsync();

        await _importer.ImportAsync(index with { Version = "0.24.0" }, locale, CancellationToken.None);

        using (Assert.EnterMultipleScope())
        {
            Assert.That(await _db.Patches.CountAsync(patch => patch.Version == "0.24.0"), Is.EqualTo(1));
            Assert.That(await _db.EternalVersions.CountAsync(version => version.Patch.Version == "0.24.0"), Is.Zero);
            Assert.That(await _db.ItemVersions.Where(version => version.Patch.Version == "0.24.0").Select(version => version.Name).ToListAsync(), Is.Empty);
            Assert.That(await _db.AbilityVersions.Where(version => version.Patch.Version == "0.24.0").Select(version => version.Name).ToListAsync(), Is.Empty);
            Assert.That(await _db.Mechanics.CountAsync(), Is.EqualTo(mechanics));
            Assert.That(await _db.Stats.CountAsync(), Is.EqualTo(stats));
        }
    }

    // Every eternal, item, anchor and ability gets a new version, and each must keep what the API doesn't have
    // while the seeded versions, the glossary and the stats stay exactly as they were.
    [Test]
    public async Task Import_LosesNothing_WhenTheBuildChangesEverything()
    {
        await TestDatabase.SeedAsync(_db);
        PatchVersions seeded = await LatestVersionsAsync();
        Dictionary<string, string> history = await VersionsOutsideAsync("0.24.0");
        Dictionary<string, string> glossary = await _db.Mechanics.AsNoTracking().ToDictionaryAsync(mechanic => mechanic.Name, mechanic => mechanic.Definition);
        Dictionary<string, Unit> stats = await _db.Stats.AsNoTracking().ToDictionaryAsync(stat => stat.Name, stat => stat.Unit);
        (ArkheronIndex? index, ArkheronLocale? locale) = await FakeArkheron.LoadBuildAsync();

        await _importer.ImportAsync(index with { Version = "0.24.0" }, ChangeEverything(locale), CancellationToken.None);
        _db.ChangeTracker.Clear();

        PatchVersions imported = await VersionsAsync("0.24.0");
        using (Assert.EnterMultipleScope())
        {
            Assert.That(seeded.Curated.Keys.Count(key => key.StartsWith("eternal")), Is.EqualTo(12));
            Assert.That(seeded.Curated.Keys.Count(key => key.StartsWith("item")), Is.EqualTo(81));
            Assert.That(seeded.Curated.Keys.Count(key => key.StartsWith("ability")), Is.EqualTo(110));
            Assert.That(imported.Curated, Is.EqualTo(seeded.Curated));
            Assert.That(await VersionsOutsideAsync("0.24.0"), Is.EqualTo(history));
            Assert.That(await _db.Mechanics.AsNoTracking().ToDictionaryAsync(mechanic => mechanic.Name, mechanic => mechanic.Definition), Is.EqualTo(glossary));
            Assert.That(await _db.Stats.AsNoTracking().ToDictionaryAsync(stat => stat.Name, stat => stat.Unit), Is.EqualTo(stats));
            Assert.That(await _db.LatestAbilityVersions.CountAsync(latest => latest.Version.Patch.Version != "0.24.0"), Is.Zero);
        }
    }

    [Test]
    public async Task Import_KeepsDamageTextAndUpgradeEffects_WhenAnAbilityChanges()
    {
        await TestDatabase.SeedAsync(_db);
        (ArkheronIndex? index, ArkheronLocale? locale) = await FakeArkheron.LoadBuildAsync();
        int blade = locale.Items.FindIndex(item => item.Identifier == "item_E01_blade_lvl2");
        locale.Items[blade] = locale.Items[blade] with
        {
            Abilities = [locale.Items[blade].Abilities[0], locale.Items[blade].Abilities[1] with { CooldownSeconds = 11m }],
        };

        await _importer.ImportAsync(index with { Version = "0.24.0" }, locale, CancellationToken.None);
        _db.ChangeTracker.Clear();

        AbilityVersion version = await _db.AbilityVersions.AsNoTracking()
            .Include(version => version.Levels).ThenInclude(level => level.Stats).ThenInclude(stat => stat.Stat)
            .Include(version => version.Mechanics).ThenInclude(mechanic => mechanic.Mechanic)
            .SingleAsync(version => version.Patch.Version == "0.24.0");
        List<AbilityLevel> levels = version.Levels.OrderBy(level => level.Level).ToList();

        using (Assert.EnterMultipleScope())
        {
            Assert.That(version.Name, Is.EqualTo("Twisting Thorn"));
            Assert.That(levels.Select(level => level.Stats.Single(stat => stat.Stat.Name == "Cooldown").Value), Is.EqualTo(new[] { 15m, 11m, 12m }));
            Assert.That(levels.Select(level => level.DamageText), Is.EqualTo(new[] { "10/40", "10/40", "10/40" }));
            Assert.That(levels.Select(level => level.UpgradeEffect), Is.EqualTo(new[] { null, null, "Eliminations reset cooldown" }));
            Assert.That(version.Mechanics.Single(mechanic => mechanic.Mechanic.Name == "Reset on Kill").UnlockedAtLevel, Is.EqualTo(3));
            Assert.That(await _db.ItemVersions.CountAsync(itemVersion => itemVersion.Patch.Version == "0.24.0"), Is.Zero);
        }
    }

    [Test]
    public async Task Import_KeepsTitleLoreAndRotation_WhenAnEternalChanges()
    {
        await TestDatabase.SeedAsync(_db);
        (ArkheronIndex? index, ArkheronLocale? locale) = await FakeArkheron.LoadBuildAsync();
        int leodin = locale.Eternals.FindIndex(eternal => eternal.DisplayName == "Leodin");
        locale.Eternals[leodin] = locale.Eternals[leodin] with { SetBonuses = [new ArkheronSetBonus("Divine: 25% Damage Reduction")] };

        await _importer.ImportAsync(index with { Version = "0.24.0" }, locale, CancellationToken.None);

        EternalVersion version = await _db.EternalVersions.AsNoTracking().SingleAsync(version => version.Patch.Version == "0.24.0");
        using (Assert.EnterMultipleScope())
        {
            Assert.That(version.SetBonusDescription, Is.EqualTo("25% Damage Reduction"));
            Assert.That(version.Title, Is.EqualTo("The Lightbringer"));
            Assert.That(version.Description, Does.StartWith("The memories of a warrior who had faith in himself."));
            Assert.That(version.IsActive, Is.False);
        }
    }

    [Test]
    public async Task Import_KeepsAnItemOutOfTheGame_WhenItChanges()
    {
        await TestDatabase.SeedAsync(_db);
        (ArkheronIndex? index, ArkheronLocale? locale) = await FakeArkheron.LoadBuildAsync();
        int fish = locale.Items.FindIndex(item => item.Identifier == "item_E00_amulet_fish");
        locale.Items[fish] = locale.Items[fish] with { ItemLore = "Splash." };

        await _importer.ImportAsync(index with { Version = "0.24.0" }, locale, CancellationToken.None);

        ItemVersion version = await _db.ItemVersions.AsNoTracking().SingleAsync(version => version.Patch.Version == "0.24.0");
        Assert.That((version.Name, version.Lore, version.IsActive), Is.EqualTo(("Coelacanth", "Splash.", false)));
    }

    // The unique index on GameIdentifier ignores case, so treating item_e01_blade as new would make the import fail on every check.
    [Test]
    public async Task Import_MatchesItems_WhenTheirIdentifiersChangeCase()
    {
        await TestDatabase.SeedAsync(_db);
        (ArkheronIndex? index, ArkheronLocale? locale) = await FakeArkheron.LoadBuildAsync();
        int items = await _db.Items.CountAsync();
        for (int item = 0; item < locale.Items.Count; item++)
        {
            locale.Items[item] = locale.Items[item] with { Identifier = locale.Items[item].Identifier.Replace("item_E01_", "item_e01_", StringComparison.Ordinal).Replace("_lvl", "_LVL", StringComparison.Ordinal) };
        }

        await _importer.ImportAsync(index with { Version = "0.24.0" }, locale, CancellationToken.None);

        using (Assert.EnterMultipleScope())
        {
            Assert.That(await _db.Items.CountAsync(), Is.EqualTo(items));
            Assert.That(await _db.ItemVersions.CountAsync(version => version.Patch.Version == "0.24.0"), Is.Zero);
            Assert.That(await _db.AbilityVersions.CountAsync(version => version.Patch.Version == "0.24.0"), Is.Zero);
        }
    }

    [Test]
    public async Task Import_AddsNewItemsMechanicsAndStats_OutOfTheGame()
    {
        await TestDatabase.SeedAsync(_db);
        (ArkheronIndex? index, ArkheronLocale? locale) = await FakeArkheron.LoadBuildAsync();
        ArkheronItem barrage = locale.Items.Single(item => item.Identifier == "item_E00_amulet_barrage");
        locale.Items.Add(barrage with
        {
            Identifier = "item_E04_amulet_hail",
            DisplayName = "Hail Amulet ",
            Abilities =
            [
                barrage.Abilities[0] with
                {
                    DisplayName = "Hail",
                    Mechanics = [new ArkheronMechanic("Frostbite", "Damage Type. Slows as it burns.", "14"), new ArkheronMechanic("aoe", "Area of Effect.", "8")],
                    Stats = [new ArkheronStat("Frostbite Duration", 2m, 2m, 3m)],
                },
            ],
        });

        await _importer.ImportAsync(index with { Version = "0.24.0" }, locale, CancellationToken.None);
        _db.ChangeTracker.Clear();

        Item item = await _db.Items.AsNoTracking().Include(item => item.Versions).SingleAsync(item => item.GameIdentifier == "item_E04_amulet_hail");
        Dictionary<string, short> mechanics = await _db.AbilityMechanics.AsNoTracking()
            .Where(mechanic => mechanic.AbilityVersion.Name == "Hail")
            .Select(mechanic => new { mechanic.Mechanic.Name, mechanic.UnlockedAtLevel })
            .ToDictionaryAsync(mechanic => mechanic.Name, mechanic => mechanic.UnlockedAtLevel);
        Mechanic frostbite = await _db.Mechanics.AsNoTracking().SingleAsync(mechanic => mechanic.Name == "Frostbite");
        Stat duration = await _db.Stats.AsNoTracking().SingleAsync(stat => stat.Name == "Frostbite Duration");

        using (Assert.EnterMultipleScope())
        {
            Assert.That((item.Slug, item.Slot, item.EternalId), Is.EqualTo(("hail-amulet", ItemSlot.Amulet, (int?)4)));
            Assert.That((item.Versions.Single().Name, item.Versions.Single().IsActive), Is.EqualTo(("Hail Amulet", false)));
            Assert.That(mechanics, Is.EqualTo(new Dictionary<string, short> { ["Frostbite"] = 1, ["AoE"] = 3 }));
            Assert.That(frostbite.Definition, Is.EqualTo("Damage Type. Slows as it burns."));
            Assert.That(duration.Unit, Is.EqualTo(Unit.Seconds));
        }
    }

    // Changes something the API supplies about every eternal, item, anchor and ability, and nothing it doesn't.
    private static ArkheronLocale ChangeEverything(ArkheronLocale locale)
    {
        static ArkheronAbility Change(ArkheronAbility ability)
        {
            return ability with { DisplayDescription = $"{ability.DisplayDescription} Changed." };
        }

        return locale with
        {
            Eternals = locale.Eternals
                .Select(eternal => eternal with { SetBonuses = [new ArkheronSetBonus($"{eternal.SetBonuses[0].DisplayName}!")], Ability = Change(eternal.Ability) })
                .ToList(),
            Items = locale.Items.Select(item => item with { ItemLore = $"{item.ItemLore} Changed.", Abilities = item.Abilities.Select(Change).ToList() }).ToList(),
            MetaAbilities = locale.MetaAbilities.Select(anchor => anchor with { Description = $"{anchor.Description} Changed." }).ToList(),
        };
    }

    // Each version written in the patch, keyed by what it's a version of.
    private async Task<PatchVersions> VersionsAsync(string patch)
    {
        List<VersionText> versions = await DescribeAsync(
            _db.EternalVersions.Where(version => version.Patch.Version == patch),
            _db.ItemVersions.Where(version => version.Patch.Version == patch),
            _db.AbilityVersions.Where(version => version.Patch.Version == patch));
        return new PatchVersions(versions.ToDictionary(version => version.Key, version => version.Curated), versions.ToDictionary(version => version.Key, version => version.Everything));
    }

    // Each eternal's, item's and ability's latest version, keyed by what it's a version of.
    private async Task<PatchVersions> LatestVersionsAsync()
    {
        List<VersionText> versions = await DescribeAsync(
            _db.EternalVersions.Where(version => _db.LatestEternalVersions.Any(latest => latest.EternalVersionId == version.Id)),
            _db.ItemVersions.Where(version => _db.LatestItemVersions.Any(latest => latest.ItemVersionId == version.Id)),
            _db.AbilityVersions.Where(version => _db.LatestAbilityVersions.Any(latest => latest.AbilityVersionId == version.Id)));
        return new PatchVersions(versions.ToDictionary(version => version.Key, version => version.Curated), versions.ToDictionary(version => version.Key, version => version.Everything));
    }

    // Every column of each version from any other patch, keyed by its patch and what it's a version of.
    private async Task<Dictionary<string, string>> VersionsOutsideAsync(string patch)
    {
        List<VersionText> versions = await DescribeAsync(
            _db.EternalVersions.Where(version => version.Patch.Version != patch),
            _db.ItemVersions.Where(version => version.Patch.Version != patch),
            _db.AbilityVersions.Where(version => version.Patch.Version != patch));
        return versions.ToDictionary(version => $"{version.Patch} {version.Key}", version => version.Everything);
    }

    // Each version as text: Curated has only what the API doesn't supply, plus the stats and mechanics that
    // ChangeEverything leaves alone; Everything has every column.
    private static async Task<List<VersionText>> DescribeAsync(IQueryable<EternalVersion> eternals, IQueryable<ItemVersion> items, IQueryable<AbilityVersion> abilities)
    {
        List<VersionText> versions = new List<VersionText>();

        foreach (EternalVersion? eternal in await eternals.AsNoTracking().Include(version => version.Patch).ToListAsync())
        {
            versions.Add(new VersionText(
                eternal.Patch.Version,
                $"eternal {eternal.EternalId}",
                $"{eternal.Title} | {eternal.Description} | {eternal.IsActive}",
                $"{eternal.Name} | {eternal.Title} | {eternal.Description} | {eternal.IconPath} | {eternal.SetBonusName} | {eternal.SetBonusDescription} | {eternal.IsActive}"));
        }

        foreach (ItemVersion? item in await items.AsNoTracking().Include(version => version.Patch).ToListAsync())
        {
            versions.Add(new VersionText(
                item.Patch.Version,
                $"item {item.ItemId}",
                $"{item.IsActive}",
                $"{item.Name} | {item.Description} | {item.Lore} | {item.IconPath} | {item.MaxStackCount} | {item.IsActive}"));
        }

        List<AbilityVersion> loaded = await abilities.AsNoTracking()
            .Include(version => version.Patch)
            .Include(version => version.Levels).ThenInclude(level => level.Stats).ThenInclude(stat => stat.Stat)
            .Include(version => version.Mechanics).ThenInclude(mechanic => mechanic.Mechanic)
            .AsSplitQuery()
            .ToListAsync();
        foreach (AbilityVersion? ability in loaded)
        {
            string mechanics = string.Join(", ", ability.Mechanics.Select(mechanic => $"{mechanic.Mechanic.Name}@{mechanic.UnlockedAtLevel}").Order());
            string levels = string.Join(" / ", ability.Levels.OrderBy(level => level.Level).Select(level =>
                $"{level.Level}: {level.DamageText} | {level.UpgradeEffect} | {string.Join(", ", level.Stats.Select(stat => $"{stat.Stat.Name}={stat.Value}").Order())}"));
            versions.Add(new VersionText(
                ability.Patch.Version,
                $"ability {ability.AbilityId}",
                $"{mechanics} | {levels}",
                $"{ability.Name} | {ability.Description} | {ability.IconPath} | {mechanics} | {levels}"));
        }

        return versions;
    }
}
