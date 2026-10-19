using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Npgsql;
using Tower.Server.Accessors;
using Tower.Server.Enums;
using Tower.Server.Models;

namespace Tower.Server.Tests;

public class DataModelTests
{
    private TowerApiFactory _factory = null!;
    private IServiceScope _scope = null!;
    private TowerDbContext _db = null!;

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

    // Each test runs in a transaction that's never committed, so no test sees another's rows.
    [SetUp]
    public async Task BeginTransactionAsync()
    {
        _scope = _factory.Services.CreateScope();
        _db = _scope.ServiceProvider.GetRequiredService<TowerDbContext>();
        await _db.Database.BeginTransactionAsync();
    }

    // Disposing the context rolls its transaction back.
    [TearDown]
    public void DisposeContext()
    {
        _db.Dispose();
        _scope.Dispose();
    }

    [Test]
    public async Task Items_RoundTripThroughEveryTable()
    {
        var patch = NewPatch();
        var cooldown = new Stat { Name = "Cooldown", Unit = Unit.Seconds };
        var stunDuration = new Stat { Name = "Stun Duration", Unit = Unit.Seconds };
        var passThrough = new Mechanic { Name = "Pass Through", Definition = "An attack or ability that hits every target in its path." };

        var parliament = NewAbilityVersion(patch, "The Parliament");
        parliament.Levels.Add(new AbilityLevel { Level = 1, DamageText = "12 per 0.5s", Stats = [new AbilityStat { Stat = cooldown, Value = 22m }] });
        var ravah = new Eternal
        {
            Id = 4,
            Slug = "ravah",
            Ability = new Ability { Versions = [parliament] },
            Versions =
            [
                new EternalVersion
                {
                    Patch = patch,
                    Name = "Ravah",
                    Title = "The Fading Huntress",
                    Description = "The memories of a bounty hunter who was caged in a Tower.",
                    IconPath = "icons/eternal_E04.png",
                    SetBonusName = "Distant",
                    SetBonusDescription = "Ranged damage increased by 25%",
                    IsActive = true,
                },
            ],
        };

        var piercingShot = NewAbilityVersion(patch, "Piercing Shot");
        for (short level = 1; level <= 3; level++)
        {
            piercingShot.Levels.Add(new AbilityLevel
            {
                Level = level,
                DamageText = "20 - 40",
                UpgradeEffect = level == 3 ? "Charged Attack has Pass Through" : null,
            });
        }
        piercingShot.Mechanics.Add(new AbilityMechanic { Mechanic = passThrough, UnlockedAtLevel = 3 });

        var unload = NewAbilityVersion(patch, "Unload");
        for (short level = 1; level <= 3; level++)
        {
            unload.Levels.Add(new AbilityLevel
            {
                Level = level,
                DamageText = "25",
                Stats =
                [
                    new AbilityStat { Stat = cooldown, Value = level == 1 ? 15m : 10m },
                    new AbilityStat { Stat = stunDuration, Value = 1m },
                ],
            });
        }
        unload.Mechanics.Add(new AbilityMechanic { Mechanic = passThrough });

        var crossbow = new Item
        {
            Slug = "talonflight-crossbow",
            GameIdentifier = "item_E04_crossbow",
            Slot = ItemSlot.Weapon,
            Eternal = ravah,
            Versions = [new ItemVersion { Patch = patch, Name = "Talonflight Crossbow", IconPath = "icons/item_E04_crossbow_lvl1.png", IsActive = true }],
            Abilities =
            [
                new ItemAbility { Ability = new Ability { Versions = [piercingShot] } },
                new ItemAbility { Ability = new Ability { Versions = [unload] }, IsSecondary = true },
            ],
        };

        var healthPotion = new Item
        {
            Slug = "health-potion",
            GameIdentifier = "item_consumable_essence_shard",
            Slot = ItemSlot.Consumable,
            Versions = [new ItemVersion { Patch = patch, Name = "Health Potion", IconPath = "icons/item_consumable_essence_shard.png", IsActive = true, MaxStackCount = 4 }],
        };

        _db.Items.AddRange(crossbow, healthPotion);
        await _db.SaveChangesAsync();
        _db.ChangeTracker.Clear();

        var saved = await _db.Items.AsNoTracking().AsSplitQuery()
            .Include(item => item.Versions)
            .Include(item => item.Eternal).ThenInclude(eternal => eternal!.Versions)
            .Include(item => item.Eternal).ThenInclude(eternal => eternal!.Ability).ThenInclude(ability => ability.Versions).ThenInclude(version => version.Levels).ThenInclude(level => level.Stats)
            .Include(item => item.Abilities).ThenInclude(link => link.Ability).ThenInclude(ability => ability.Versions).ThenInclude(version => version.Levels).ThenInclude(level => level.Stats).ThenInclude(stat => stat.Stat)
            .Include(item => item.Abilities).ThenInclude(link => link.Ability).ThenInclude(ability => ability.Versions).ThenInclude(version => version.Mechanics).ThenInclude(mechanic => mechanic.Mechanic)
            .SingleAsync(item => item.Id == crossbow.Id);
        var savedPotionVersion = await _db.ItemVersions.AsNoTracking().SingleAsync(version => version.ItemId == healthPotion.Id);

        var eternal = saved.Eternal!;
        var primary = saved.Abilities.Single(link => !link.IsSecondary).Ability.Versions.Single();
        var primaryLevels = primary.Levels.OrderBy(level => level.Level).ToList();
        var secondary = saved.Abilities.Single(link => link.IsSecondary).Ability.Versions.Single();
        var secondaryLevels = secondary.Levels.OrderBy(level => level.Level).ToList();

        using (Assert.EnterMultipleScope())
        {
            Assert.That(saved.Slot, Is.EqualTo(ItemSlot.Weapon));
            Assert.That(saved.Versions.Single().Name, Is.EqualTo("Talonflight Crossbow"));

            Assert.That(eternal.Id, Is.EqualTo(4));
            Assert.That(eternal.Versions.Single().SetBonusName, Is.EqualTo("Distant"));
            Assert.That(eternal.Ability.Versions.Single().Levels.Single().Stats.Single().Value, Is.EqualTo(22m));

            Assert.That(primaryLevels.Select(level => level.Level), Is.EqualTo(new short[] { 1, 2, 3 }));
            Assert.That(primaryLevels[0].Stats, Is.Empty);
            Assert.That(primaryLevels[2].UpgradeEffect, Is.EqualTo("Charged Attack has Pass Through"));
            Assert.That(primary.Mechanics.Single().UnlockedAtLevel, Is.EqualTo(3));

            Assert.That(secondary.Name, Is.EqualTo("Unload"));
            Assert.That(
                secondaryLevels.Select(level => level.Stats.Single(stat => stat.Stat.Name == "Cooldown").Value),
                Is.EqualTo(new[] { 15m, 10m, 10m }));
            Assert.That(secondaryLevels[0].Stats.Single(stat => stat.Stat.Name == "Stun Duration").Stat.Unit, Is.EqualTo(Unit.Seconds));
            Assert.That(secondary.Mechanics.Single().UnlockedAtLevel, Is.EqualTo(1));

            Assert.That(saved.Versions.Single().MaxStackCount, Is.EqualTo(1));
            Assert.That(savedPotionVersion.MaxStackCount, Is.EqualTo(4));
        }
    }

    [Test]
    public void Ability_SharedByTwoItems_IsRejected()
    {
        var shared = new Ability();
        _db.Items.AddRange(
            new Item { Slug = "elusive-crown", GameIdentifier = "item_E00_crown_anticc", Slot = ItemSlot.Crown, Abilities = [new ItemAbility { Ability = shared }] },
            new Item { Slug = "vitality-crown", GameIdentifier = "item_E00_crown_essence", Slot = ItemSlot.Crown, Abilities = [new ItemAbility { Ability = shared }] });

        Assert.That(ViolatedConstraint(), Is.EqualTo("ItemAbilities_AbilityId_key"));
    }

    [Test]
    public void SecondAbilityVersion_InTheSamePatch_IsRejected()
    {
        var patch = NewPatch();
        _db.Abilities.Add(new Ability
        {
            Versions =
            [
                NewAbilityVersion(patch, "Shadowsmoke"),
                NewAbilityVersion(patch, "Shadowsmoke"),
            ],
        });

        Assert.That(ViolatedConstraint(), Is.EqualTo("AbilityVersionsAbilityIdPatchIdKey"));
    }

    [Test]
    public async Task SeedScript_LoadsTheGame()
    {
        var script = await File.ReadAllTextAsync(Path.Combine(AppContext.BaseDirectory, "Database", "Seed.sql"));
        await using (var seed = new NpgsqlCommand(script, (NpgsqlConnection)_db.Database.GetDbConnection()))
        {
            await seed.ExecuteNonQueryAsync();
        }

        var eternals = await _db.EternalVersions.AsNoTracking().ToDictionaryAsync(version => version.Name, version => version.IsActive);
        var items = await _db.ItemVersions.AsNoTracking().ToDictionaryAsync(version => version.Name, version => version.IsActive);
        var shadowsmoke = await _db.AbilityLevels.AsNoTracking()
            .SingleAsync(level => level.AbilityVersion.Name == "Shadowsmoke" && level.Level == 3);
        var passThrough = await _db.AbilityMechanics.AsNoTracking()
            .SingleAsync(mechanic => mechanic.AbilityVersion.Name == "Piercing Shot" && mechanic.Mechanic.Name == "Pass Through");
        var unloadCooldowns = await _db.AbilityStats.AsNoTracking()
            .Where(stat => stat.AbilityLevel.AbilityVersion.Name == "Unload" && stat.Stat.Name == "Cooldown")
            .OrderBy(stat => stat.AbilityLevel.Level)
            .Select(stat => stat.Value)
            .ToListAsync();
        var slashing = await _db.AbilityLevels.AsNoTracking()
            .SingleAsync(level => level.AbilityVersion.Name == "Slashing Variation" && level.Level == 1);

        using (Assert.EnterMultipleScope())
        {
            Assert.That(eternals, Has.Count.EqualTo(12));
            Assert.That(eternals["Ravah"], Is.True);
            Assert.That(eternals["Leodin"], Is.False);
            Assert.That(items, Has.Count.EqualTo(85));
            Assert.That(items["Shadowsmoke Crown"], Is.True);
            Assert.That(items["Coelacanth"], Is.False);
            Assert.That(shadowsmoke.UpgradeEffect, Is.EqualTo("You and your teammates gain 1.5 seconds of invisibility when leaving smoke."));
            Assert.That(passThrough.UnlockedAtLevel, Is.EqualTo(3));
            Assert.That(unloadCooldowns, Is.EqualTo(new[] { 15m, 10m, 10m }));
            Assert.That(slashing.DamageText, Is.EqualTo("15 / 15 / 10+10"));
        }
    }

    private string? ViolatedConstraint()
    {
        var exception = Assert.ThrowsAsync<DbUpdateException>(() => _db.SaveChangesAsync());
        return (exception?.InnerException as PostgresException)?.ConstraintName;
    }

    private static Patch NewPatch()
    {
        return new() { Version = "1.0.0", ReleasedOn = new DateOnly(2026, 10, 1) };
    }

    private static AbilityVersion NewAbilityVersion(Patch patch, string name)
    {
        return new()
        {
            Patch = patch,
            Name = name,
            Description = $"{name} description.",
            IconPath = "icons/item_E04_ability_0.png",
        };
    }
}
