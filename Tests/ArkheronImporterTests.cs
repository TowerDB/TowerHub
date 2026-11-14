using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Tower.Server.Enums;
using Tower.Server.Models.Arkheron;
using Tower.Server.Models.Entities;
using Tower.Server.Models.Responses;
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
            Assert.That(fireCage, Is.EquivalentTo(new[] { "Aoe", "Searing", "Underground Attack" }));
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
            .Include(version => version.Levels).ThenInclude(level => level.Attacks)
            .Include(version => version.Levels).ThenInclude(level => level.Stats).ThenInclude(stat => stat.Stat)
            .Include(version => version.Mechanics).ThenInclude(mechanic => mechanic.Mechanic)
            .SingleAsync(version => version.Patch.Version == "0.24.0");
        List<AbilityLevel> levels = version.Levels.OrderBy(level => level.Level).ToList();

        using (Assert.EnterMultipleScope())
        {
            Assert.That(version.Name, Is.EqualTo("Twisting Thorn"));
            Assert.That(levels.Select(level => level.Stats.Single(stat => stat.Stat.Name == "Cooldown").Value), Is.EqualTo(new[] { 15m, 11m, 12m }));
            Assert.That(levels.Select(Damage), Is.EqualTo(new[] { "10 / 40", "10 / 40", "10 / 40" }));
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

    // A build that gives titles owns them: an unchanged one writes nothing, a changed one is a new version, and a new eternal starts with it.
    [Test]
    public async Task Import_TakesTitles_WhenTheBuildHasThem()
    {
        await TestDatabase.SeedAsync(_db);
        (ArkheronIndex? index, ArkheronLocale? locale) = await FakeArkheron.LoadBuildAsync();
        int dahla = locale.Eternals.FindIndex(eternal => eternal.DisplayName == "Dahla");
        int irenna = locale.Eternals.FindIndex(eternal => eternal.DisplayName == "Irenna");
        locale.Eternals[dahla] = locale.Eternals[dahla] with { Title = "The Dancer" };
        locale.Eternals[irenna] = locale.Eternals[irenna] with { Title = "The Bear" };
        locale.Eternals.Add(locale.Eternals[irenna] with { Identifier = "eternal_E12", DisplayName = "Shasur", Title = "The Assassin" });

        await _importer.ImportAsync(index with { Version = "0.24.0" }, locale, CancellationToken.None);
        _db.ChangeTracker.Clear();

        List<EternalVersion> versions = await _db.EternalVersions.AsNoTracking()
            .Where(version => version.Patch.Version == "0.24.0")
            .OrderBy(version => version.EternalId)
            .ToListAsync();
        using (Assert.EnterMultipleScope())
        {
            Assert.That(versions.Select(version => (version.EternalId, version.Title)), Is.EqualTo(new[] { (2, "The Bear"), (12, "The Assassin") }));
            Assert.That(versions[0].Description, Does.StartWith("The memories of a knight who failed."));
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
                    Mechanics = [new ArkheronMechanic("Frostbite", "Damage Type. Slows as it burns.", [1, 2, 3]), new ArkheronMechanic("aoe", "Area of Effect.", [3])],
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

    [Test]
    public async Task Import_Fails_WhenAnItemsLevelDisagreesWithItsIdentifier()
    {
        await TestDatabase.SeedAsync(_db);
        (ArkheronIndex? index, ArkheronLocale? locale) = await FakeArkheron.LoadBuildAsync();
        int blade = locale.Items.FindIndex(item => item.Identifier == "item_E01_blade_lvl2");
        locale.Items[blade] = locale.Items[blade] with { UpgradeLevel = 3 };

        InvalidOperationException? exception = await Assert.ThrowsAsync<InvalidOperationException>(() => _importer.ImportAsync(index with { Version = "0.24.0" }, locale, CancellationToken.None));

        Assert.That(exception!.Message, Does.Contain("item_E01_blade_lvl2"));
    }

    [Test]
    public async Task Import_ReadsTheNextBuild_IntoAnEmptyDatabase()
    {
        (ArkheronIndex? index, ArkheronLocale? locale) = await FakeArkheron.LoadBuildAsync(FakeArkheron.NextBuild);

        await _importer.ImportAsync(index, locale, CancellationToken.None);
        _db.ChangeTracker.Clear();

        AbilityMechanic twistingThorn = await _db.AbilityMechanics.AsNoTracking()
            .SingleAsync(mechanic => mechanic.AbilityVersion.Name == "Twisting Thorn" && mechanic.Mechanic.Name == "Reset on Kill");
        Stat payback = await _db.Stats.AsNoTracking().SingleAsync(stat => stat.Name == "Payback");
        AbilityVersion barrage = await _db.AbilityVersions.AsNoTracking().SingleAsync(version => version.Name == "Barrage");
        AbilityVersion silence = await _db.AbilityVersions.AsNoTracking().SingleAsync(version => version.Name == "Silence");
        AbilityVersion cullTheHerd = await _db.AbilityVersions.AsNoTracking().SingleAsync(version => version.Name == "Cull the Herd");
        AbilityVersion groundlings = await _db.AbilityVersions.AsNoTracking().SingleAsync(version => version.Name == "Gloomy Groundlings");
        Eternal shasur = await _db.Eternals.AsNoTracking().Include(eternal => eternal.Versions).SingleAsync(eternal => eternal.Id == 12);
        List<string> shasurItems = await _db.Items.AsNoTracking().Where(item => item.EternalId == 12).Select(item => item.GameIdentifier).OrderBy(identifier => identifier).ToListAsync();

        using (Assert.EnterMultipleScope())
        {
            Assert.That(index.Version, Is.EqualTo(FakeArkheron.NextBuild));
            Assert.That(twistingThorn.UnlockedAtLevel, Is.EqualTo(3));
            // With no glossary to match, a stat's unit is guessed from its name.
            Assert.That(payback.Unit, Is.EqualTo(Unit.Percent));
            // The cooldown the API writes at the end of a description is a stat.
            Assert.That(barrage.Description, Is.EqualTo("Rain down a barrage of projectiles, dealing 40 damage and slow for 0.5s."));
            // The API's capitals for keywords go to plain case, except where a sentence starts, and HP stays.
            Assert.That(silence.Description, Is.EqualTo("Silence nearby enemies 4m AoE for 4s and deal 25 damage."));
            Assert.That(cullTheHerd.Description, Does.StartWith("A primal scream that lacerates enemies in a 7m AoE, dealing 20 crushing damage and causing them to bleed for 10 damage over 5s."));
            Assert.That(groundlings.Description, Is.EqualTo("Summon 2 Gloomies that attack nearby enemies for 7 damage/0.5s each for 5s. While not attacking, they heal you and teammates for 1.3 HP/0.5s each within a 2m aura, with 50% lifesteal."));
            Assert.That(await _db.Eternals.CountAsync(), Is.EqualTo(13));
            Assert.That((shasur.Slug, shasur.Versions.Single().Name, shasur.Versions.Single().SetBonusName), Is.EqualTo(("shasur", "Shasur", "Vampiric")));
            Assert.That(shasurItems, Is.EqualTo(new[] { "item_E12_amulet_trap", "item_E12_crown_shadowstep", "item_E12_daggers", "item_E12_fan" }));
        }
    }

    // V11 renamed the glossary rows to the game's new names, so the next build matches them by name.
    [Test]
    public async Task Import_UsesTheRenamedGlossary_WhenTheNextBuildHasNewNames()
    {
        await TestDatabase.SeedAsync(_db);
        (ArkheronIndex? index, ArkheronLocale? locale) = await FakeArkheron.LoadBuildAsync(FakeArkheron.NextBuild);
        int mechanics = await _db.Mechanics.CountAsync();
        Dictionary<string, Unit> stats = await _db.Stats.AsNoTracking().ToDictionaryAsync(stat => stat.Name, stat => stat.Unit);
        Dictionary<int, bool> rotation = await _db.LatestEternalVersions.AsNoTracking().Select(latest => new { latest.EternalId, latest.Version.IsActive }).ToDictionaryAsync(latest => latest.EternalId, latest => latest.IsActive);

        await _importer.ImportAsync(index, locale, CancellationToken.None);
        _db.ChangeTracker.Clear();

        List<string> speedBoost = await _db.AbilityMechanics.AsNoTracking()
            .Where(mechanic => mechanic.Mechanic.Name == "Speed Boost" && mechanic.AbilityVersion.Patch.Version == FakeArkheron.NextBuild)
            .Select(mechanic => mechanic.AbilityVersion.Name)
            .ToListAsync();
        Dictionary<int, bool> after = await _db.LatestEternalVersions.AsNoTracking()
            .Where(latest => rotation.Keys.Contains(latest.EternalId))
            .Select(latest => new { latest.EternalId, latest.Version.IsActive })
            .ToDictionaryAsync(latest => latest.EternalId, latest => latest.IsActive);
        EternalVersion shasur = await _db.EternalVersions.AsNoTracking().SingleAsync(version => version.EternalId == 12);

        using (Assert.EnterMultipleScope())
        {
            Assert.That(await _db.Mechanics.CountAsync(), Is.EqualTo(mechanics));
            Assert.That(await _db.Stats.AsNoTracking().ToDictionaryAsync(stat => stat.Name, stat => stat.Unit), Is.EqualTo(stats));
            Assert.That(stats["Payback"], Is.EqualTo(Unit.Percent));
            Assert.That(speedBoost, Is.Not.Empty);
            // The API doesn't say what's in rotation, so it carries over, and a new eternal starts out.
            Assert.That(after, Is.EqualTo(rotation));
            Assert.That(shasur.IsActive, Is.False);
        }
    }

    // The API gives a level 3 upgrade for the item. It goes to the secondary ability, or the only one, unless the primary already has one.
    [Test]
    public async Task Import_TakesLevelThreeUpgradesFromTheNextBuild()
    {
        await TestDatabase.SeedAsync(_db);
        (ArkheronIndex? index, ArkheronLocale? locale) = await FakeArkheron.LoadBuildAsync(FakeArkheron.NextBuild);
        int blade = locale.Items.FindIndex(item => item.Identifier == "item_E01_blade_lvl3");
        locale.Items[blade] = locale.Items[blade] with { UpgradeInfo = "Eliminations reset the cooldown" };

        await _importer.ImportAsync(index, locale, CancellationToken.None);
        _db.ChangeTracker.Clear();

        List<string?> Effects(string ability)
        {
            return _db.AbilityLevels.AsNoTracking()
                .Where(level => level.AbilityVersion.Name == ability && level.AbilityVersion.Patch.Version == FakeArkheron.NextBuild)
                .OrderBy(level => level.Level)
                .Select(level => level.UpgradeEffect)
                .ToList();
        }

        using (Assert.EnterMultipleScope())
        {
            // Item level text, as the API wrote it, replaces the seeded effect.
            Assert.That(Effects("Vanish"), Is.EqualTo(new string?[] { null, null, "When leaving Vanish, you are invulnerable to damage for.5 seconds" }));
            Assert.That(Effects("Twisting Thorn"), Is.EqualTo(new string?[] { null, null, "Eliminations reset the cooldown" }));
            Assert.That(Effects("Slashing Variation"), Is.EqualTo(new string?[] { null, null, null }));
            // A new item's upgrade goes to its secondary ability.
            Assert.That(Effects("Slash the River"), Is.EqualTo(new string?[] { null, null, null }));
            Assert.That(Effects("Crack the Mountain"), Is.EqualTo(new string?[] { null, null, "Crack the Mountain has 100% LIfesteal" }));
            // An upgrade the seed has on the primary attack stays there.
            Assert.That(Effects("Dav's Darts"), Is.EqualTo(new string?[] { null, null, "Dav's Darts have Homing" }));
            Assert.That(Effects("Wall"), Is.EqualTo(new string?[] { null, null, null }));
            Assert.That(Effects("Tanglefoot Trap"), Is.EqualTo(new string?[] { null, null, "2 Tanglefoot Traps may be deployed" }));
        }
    }

    // Damage comes from the API's damage values, but damage the build didn't change keeps the layout the seed gave it.
    [Test]
    public async Task Import_TakesDamageFromTheNextBuild()
    {
        await TestDatabase.SeedAsync(_db);
        (ArkheronIndex? index, ArkheronLocale? locale) = await FakeArkheron.LoadBuildAsync(FakeArkheron.NextBuild);

        await _importer.ImportAsync(index, locale, CancellationToken.None);
        _db.ChangeTracker.Clear();

        using (Assert.EnterMultipleScope())
        {
            // Changed by the build.
            Assert.That(await DamageOfAsync("Savage Leap"), Is.EqualTo(new[] { "40", "40", "40" }));
            Assert.That(await DamageOfAsync("Curtain Call"), Is.EqualTo(new[] { "30" }));
            Assert.That(await DamageOfAsync("Yah'Towa"), Is.EqualTo(new[] { "7", "7", "7" }));
            // Charge, damage over time and ticks.
            Assert.That(await DamageOfAsync("Charging Slam"), Is.EqualTo(new[] { "40-60" }));
            Assert.That(await DamageOfAsync("Fire Cage"), Is.EqualTo(new[] { "20-45 + 15 over 3s" }));
            Assert.That(await DamageOfAsync("Flamepath"), Is.EqualTo(new[] { "12 per 0.5s + 15 over 3s", "12 per 0.5s + 15 over 3s", "12 per 0.5s + 15 over 3s" }));
            // Not changed, so three hits at once stay "3×9" rather than becoming three swings.
            Assert.That(await DamageOfAsync("Dav's Darts"), Is.EqualTo(new[] { "3×9", "3×9", "3×9" }));
            // The API lists no damage for these, only a string and healing, so they carry over.
            Assert.That(await DamageOfAsync("Sharp Burst"), Is.EqualTo(new[] { "10×5", "10×5", "10×5" }));
            Assert.That(await DamageOfAsync("Petal Dance"), Is.EqualTo(new string?[] { null, null, null }));
        }
    }

    private async Task<List<string?>> DamageOfAsync(string ability)
    {
        AbilityVersion version = await _db.AbilityVersions.AsNoTracking()
            .Include(version => version.Levels).ThenInclude(level => level.Attacks)
            .Where(version => version.Name == ability)
            .OrderByDescending(version => version.PatchId)
            .FirstAsync();
        return version.Levels.OrderBy(level => level.Level).Select(Damage).ToList();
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

    private static string? Damage(AbilityLevel level)
    {
        return DamageFormatter.Format(level.Attacks.OrderBy(attack => attack.Sequence).ThenBy(attack => attack.Hit)
            .Select(attack => new AttackValue(attack.Sequence, attack.Hit, attack.Kind, attack.Value, attack.MaxValue, attack.DurationSeconds, attack.IntervalSeconds)));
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
            .Include(version => version.Levels).ThenInclude(level => level.Attacks)
            .Include(version => version.Levels).ThenInclude(level => level.Stats).ThenInclude(stat => stat.Stat)
            .Include(version => version.Mechanics).ThenInclude(mechanic => mechanic.Mechanic)
            .AsSplitQuery()
            .ToListAsync();
        foreach (AbilityVersion? ability in loaded)
        {
            string mechanics = string.Join(", ", ability.Mechanics.Select(mechanic => $"{mechanic.Mechanic.Name}@{mechanic.UnlockedAtLevel}").Order());
            string levels = string.Join(" / ", ability.Levels.OrderBy(level => level.Level).Select(level =>
                $"{level.Level}: {Damage(level)} | {level.UpgradeEffect} | {string.Join(", ", level.Stats.Select(stat => $"{stat.Stat.Name}={stat.Value}").Order())}"));
            versions.Add(new VersionText(
                ability.Patch.Version,
                $"ability {ability.AbilityId}",
                $"{mechanics} | {levels}",
                $"{ability.Name} | {ability.Description} | {ability.IconPath} | {mechanics} | {levels}"));
        }

        return versions;
    }
}
