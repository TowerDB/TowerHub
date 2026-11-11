using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Npgsql;
using Tower.Server.Enums;
using Tower.Server.Models.Entities;
using Tower.Server.Models.Responses;
using Tower.Server.Utilities;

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
        Patch patch = NewPatch();
        Stat cooldown = new Stat { Name = "Cooldown", Unit = Unit.Seconds };
        Stat stunDuration = new Stat { Name = "Stun Duration", Unit = Unit.Seconds };
        Mechanic passThrough = new Mechanic { Name = "Pass Through", Definition = "An attack or ability that hits every target in its path." };

        AbilityVersion parliament = NewAbilityVersion(patch, "The Parliament");
        parliament.Levels.Add(new AbilityLevel { Level = 1, Attacks = [new AbilityAttack { Sequence = 1, Hit = 1, Kind = DamageKind.Periodic, Value = 12m, IntervalSeconds = 0.5m }], Stats = [new AbilityStat { Stat = cooldown, Value = 22m }] });
        Eternal ravah = new Eternal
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

        AbilityVersion piercingShot = NewAbilityVersion(patch, "Piercing Shot");
        for (short level = 1; level <= 3; level++)
        {
            piercingShot.Levels.Add(new AbilityLevel
            {
                Level = level,
                Attacks = [new AbilityAttack { Sequence = 1, Hit = 1, Kind = DamageKind.Direct, Value = 20m, MaxValue = 40m }],
                UpgradeEffect = level == 3 ? "Charged Attack has Pass Through" : null,
            });
        }
        piercingShot.Mechanics.Add(new AbilityMechanic { Mechanic = passThrough, UnlockedAtLevel = 3 });

        AbilityVersion unload = NewAbilityVersion(patch, "Unload");
        for (short level = 1; level <= 3; level++)
        {
            unload.Levels.Add(new AbilityLevel
            {
                Level = level,
                Attacks = [new AbilityAttack { Sequence = 1, Hit = 1, Kind = DamageKind.Direct, Value = 25m }],
                Stats =
                [
                    new AbilityStat { Stat = cooldown, Value = level == 1 ? 15m : 10m },
                    new AbilityStat { Stat = stunDuration, Value = 1m },
                ],
            });
        }
        unload.Mechanics.Add(new AbilityMechanic { Mechanic = passThrough });

        Item crossbow = new Item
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

        Item healthPotion = new Item
        {
            Slug = "health-potion",
            GameIdentifier = "item_consumable_essence_shard",
            Slot = ItemSlot.Consumable,
            Versions = [new ItemVersion { Patch = patch, Name = "Health Potion", IconPath = "icons/item_consumable_essence_shard.png", IsActive = true, MaxStackCount = 4 }],
        };

        _db.Items.AddRange(crossbow, healthPotion);
        await _db.SaveChangesAsync();
        _db.ChangeTracker.Clear();

        Item saved = await _db.Items.AsNoTracking().AsSplitQuery()
            .Include(item => item.Versions)
            .Include(item => item.Eternal).ThenInclude(eternal => eternal!.Versions)
            .Include(item => item.Eternal).ThenInclude(eternal => eternal!.Ability).ThenInclude(ability => ability.Versions).ThenInclude(version => version.Levels).ThenInclude(level => level.Stats)
            .Include(item => item.Abilities).ThenInclude(link => link.Ability).ThenInclude(ability => ability.Versions).ThenInclude(version => version.Levels).ThenInclude(level => level.Stats).ThenInclude(stat => stat.Stat)
            .Include(item => item.Abilities).ThenInclude(link => link.Ability).ThenInclude(ability => ability.Versions).ThenInclude(version => version.Mechanics).ThenInclude(mechanic => mechanic.Mechanic)
            .SingleAsync(item => item.Id == crossbow.Id);
        ItemVersion savedPotionVersion = await _db.ItemVersions.AsNoTracking().SingleAsync(version => version.ItemId == healthPotion.Id);

        Eternal eternal = saved.Eternal!;
        AbilityVersion primary = saved.Abilities.Single(link => !link.IsSecondary).Ability.Versions.Single();
        List<AbilityLevel> primaryLevels = primary.Levels.OrderBy(level => level.Level).ToList();
        AbilityVersion secondary = saved.Abilities.Single(link => link.IsSecondary).Ability.Versions.Single();
        List<AbilityLevel> secondaryLevels = secondary.Levels.OrderBy(level => level.Level).ToList();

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
    public async Task Ability_SharedByTwoItems_IsRejected()
    {
        Ability shared = new Ability();
        _db.Items.AddRange(
            new Item { Slug = "elusive-crown", GameIdentifier = "item_E00_crown_anticc", Slot = ItemSlot.Crown, Abilities = [new ItemAbility { Ability = shared }] },
            new Item { Slug = "vitality-crown", GameIdentifier = "item_E00_crown_essence", Slot = ItemSlot.Crown, Abilities = [new ItemAbility { Ability = shared }] });

        Assert.That(await ViolatedConstraint(), Is.EqualTo("ItemAbilities_AbilityId_key"));
    }

    [Test]
    public async Task SecondAbilityVersion_InTheSamePatch_IsRejected()
    {
        Patch patch = NewPatch();
        _db.Abilities.Add(new Ability
        {
            Versions =
            [
                NewAbilityVersion(patch, "Shadowsmoke"),
                NewAbilityVersion(patch, "Shadowsmoke"),
            ],
        });

        Assert.That(await ViolatedConstraint(), Is.EqualTo("AbilityVersionsAbilityIdPatchIdKey"));
    }

    [Test]
    public async Task Users_RoundTrip()
    {
        User user = new User
        {
            DiscordId = 76561198000000001,
            Username = "Ravah",
            AvatarUrl = "https://cdn.discordapp.com/avatars/76561198000000001/ravah.png",
            UserRole = Role.Creator,
            IsBanned = true,
        };
        _db.Users.Add(user);
        await _db.SaveChangesAsync();
        _db.ChangeTracker.Clear();

        User saved = await _db.Users.AsNoTracking().SingleAsync(row => row.Id == user.Id);

        using (Assert.EnterMultipleScope())
        {
            Assert.That(saved.DiscordId, Is.EqualTo(76561198000000001));
            Assert.That(saved.Username, Is.EqualTo("Ravah"));
            Assert.That(saved.AvatarUrl, Is.EqualTo("https://cdn.discordapp.com/avatars/76561198000000001/ravah.png"));
            Assert.That(saved.UserRole, Is.EqualTo(Role.Creator));
            Assert.That(saved.IsBanned, Is.True);
        }
    }

    [Test]
    public async Task Username_DifferingOnlyInCase_IsRejected()
    {
        _db.Users.AddRange(
            new User { DiscordId = 76561198000000001, Username = "Ravah" },
            new User { DiscordId = 76561198000000002, Username = "rAVAH" });

        Assert.That(await ViolatedConstraint(), Is.EqualTo("UsersUsernameKey"));
    }

    [Test]
    public async Task Users_WithNoUsernameYet_DontClash()
    {
        _db.Users.AddRange(
            new User { DiscordId = 76561198000000001 },
            new User { DiscordId = 76561198000000002 });

        await Assert.DoesNotThrowAsync(() => _db.SaveChangesAsync());
    }

    [Test]
    public async Task TheMigrations_AddTowerHubsOwnAccounts_WhichNoOneSignsInTo()
    {
        List<string?> usernames = await _db.Users.AsNoTracking().Where(user => user.DiscordId <= 2).Select(user => user.Username).ToListAsync();

        Assert.That(usernames, Is.EquivalentTo(new[] { "TowerHub Official", "Arkheron Official" }));
    }

    [Test]
    public async Task Guides_RoundTrip()
    {
        User author = new User { DiscordId = 76561198000000001, Username = "Ravah" };
        Guide guide = new Guide
        {
            Slug = "ravah-101",
            Category = GuideCategory.Eternal,
            Author = author,
            Title = "Ravah 101",
            Summary = "Getting started with Ravah.",
            Body = "Open with The Parliament.",
            PublishedAt = new DateTimeOffset(2026, 10, 1, 12, 0, 0, TimeSpan.Zero),
        };
        Guide general = new Guide
        {
            Slug = "ranked-basics",
            Category = GuideCategory.General,
            Author = author,
            Title = "Ranked basics",
            Summary = "What to know before your first ranked match.",
            Body = "Play safe.",
            PublishedAt = new DateTimeOffset(2026, 10, 2, 12, 0, 0, TimeSpan.Zero),
            UpdatedAt = new DateTimeOffset(2026, 10, 3, 12, 0, 0, TimeSpan.Zero),
        };
        _db.Guides.AddRange(guide, general);
        await _db.SaveChangesAsync();
        _db.ChangeTracker.Clear();

        Guide saved = await _db.Guides.AsNoTracking().SingleAsync(row => row.Id == guide.Id);
        Guide savedGeneral = await _db.Guides.AsNoTracking().SingleAsync(row => row.Id == general.Id);

        using (Assert.EnterMultipleScope())
        {
            Assert.That(saved.Category, Is.EqualTo(GuideCategory.Eternal));
            Assert.That(saved.AuthorId, Is.EqualTo(author.Id));
            Assert.That(saved.Title, Is.EqualTo("Ravah 101"));
            Assert.That(saved.Summary, Is.EqualTo("Getting started with Ravah."));
            Assert.That(saved.Body, Is.EqualTo("Open with The Parliament."));
            Assert.That(saved.PublishedAt, Is.EqualTo(new DateTimeOffset(2026, 10, 1, 12, 0, 0, TimeSpan.Zero)));
            Assert.That(saved.UpdatedAt, Is.Null);
            Assert.That(savedGeneral.Category, Is.EqualTo(GuideCategory.General));
            Assert.That(savedGeneral.UpdatedAt, Is.EqualTo(new DateTimeOffset(2026, 10, 3, 12, 0, 0, TimeSpan.Zero)));
        }
    }

    // The privacy policy promises that deleting an account deletes everything stored with it.
    [Test]
    public async Task DeletingAUser_DeletesTheirGuides()
    {
        User author = new User { DiscordId = 76561198000000001, Username = "Ravah" };
        _db.Guides.Add(new Guide
        {
            Slug = "ranked-basics",
            Author = author,
            Title = "Ranked basics",
            Summary = "What to know before your first ranked match.",
            Body = "Play safe.",
            PublishedAt = new DateTimeOffset(2026, 10, 2, 12, 0, 0, TimeSpan.Zero),
        });
        await _db.SaveChangesAsync();

        await _db.Users.Where(user => user.Id == author.Id).ExecuteDeleteAsync();

        Assert.That(await _db.Guides.AnyAsync(guide => guide.AuthorId == author.Id), Is.False);
    }

    [Test]
    public async Task Builds_RoundTrip()
    {
        User author = new User { DiscordId = 76561198000000001, Username = "Ravah" };
        Build build = NewBuild(author, NewPatch());
        build.UpdatedAt = new DateTimeOffset(2026, 10, 3, 12, 0, 0, TimeSpan.Zero);
        build.Tags = [new BuildTag { Tag = Tag.Nuker }, new BuildTag { Tag = Tag.Mobile }];
        _db.Builds.Add(build);
        await _db.SaveChangesAsync();
        _db.ChangeTracker.Clear();

        Build saved = await _db.Builds.AsNoTracking()
            .Include(row => row.Patch)
            .Include(row => row.Crown)
            .Include(row => row.Amulet)
            .Include(row => row.FirstWeapon)
            .Include(row => row.SecondWeapon)
            .Include(row => row.Anchor)
            .Include(row => row.Consumable)
            .Include(row => row.Tags)
            .SingleAsync(row => row.Id == build.Id);

        using (Assert.EnterMultipleScope())
        {
            Assert.That(saved.AuthorId, Is.EqualTo(author.Id));
            Assert.That(saved.Patch.Version, Is.EqualTo("1.0.0"));
            Assert.That(saved.Name, Is.EqualTo("Shadow Hunter"));
            Assert.That(saved.Summary, Is.EqualTo("Pick targets off from the smoke."));
            Assert.That(saved.Crown.Slug, Is.EqualTo("shadowsmoke-crown"));
            Assert.That(saved.Amulet.Slug, Is.EqualTo("stalking-amulet"));
            Assert.That(saved.FirstWeapon.Slug, Is.EqualTo("talonflight-crossbow"));
            Assert.That(saved.SecondWeapon.Slug, Is.EqualTo("ringblade"));
            Assert.That(saved.Anchor.Slug, Is.EqualTo("last-wish"));
            Assert.That(saved.Consumable.Slug, Is.EqualTo("health-potion"));
            Assert.That(saved.PublishedAt, Is.EqualTo(new DateTimeOffset(2026, 10, 1, 12, 0, 0, TimeSpan.Zero)));
            Assert.That(saved.UpdatedAt, Is.EqualTo(new DateTimeOffset(2026, 10, 3, 12, 0, 0, TimeSpan.Zero)));
            Assert.That(saved.Tags.Select(tag => tag.Tag), Is.EquivalentTo(new[] { Tag.Nuker, Tag.Mobile }));
        }
    }

    [Test]
    public async Task Build_WithTheSameWeaponTwice_IsRejected()
    {
        Build build = NewBuild(new User { DiscordId = 76561198000000001, Username = "Ravah" }, NewPatch());
        build.SecondWeapon = build.FirstWeapon;
        _db.Builds.Add(build);

        Assert.That(await ViolatedConstraint(), Is.EqualTo("BuildsWeaponsCheck"));
    }

    [Test]
    public async Task DeletingAUser_DeletesTheirBuilds()
    {
        User author = new User { DiscordId = 76561198000000001, Username = "Ravah" };
        Build build = NewBuild(author, NewPatch());
        build.Tags = [new BuildTag { Tag = Tag.Frontline }];
        _db.Builds.Add(build);
        await _db.SaveChangesAsync();

        await _db.Users.Where(user => user.Id == author.Id).ExecuteDeleteAsync();

        using (Assert.EnterMultipleScope())
        {
            Assert.That(await _db.Builds.AnyAsync(row => row.AuthorId == author.Id), Is.False);
            Assert.That(await _db.BuildTags.AnyAsync(tag => tag.BuildId == build.Id), Is.False);
        }
    }

    [Test]
    public async Task NewsArticles_RoundTrip()
    {
        NewsArticle article = new NewsArticle
        {
            Slug = "developer-update-1",
            Category = NewsCategory.Announcement,
            Author = new User { DiscordId = 76561198000000001, Username = "Ravah" },
            Title = "Developer Update #1",
            Summary = "What the team is working on.",
            Body = "A new eternal is on the way.",
            PublishedAt = new DateTimeOffset(2026, 10, 1, 12, 0, 0, TimeSpan.Zero),
            SteamGid = "1846651706683120",
        };
        _db.NewsArticles.Add(article);
        await _db.SaveChangesAsync();
        _db.ChangeTracker.Clear();

        NewsArticle saved = await _db.NewsArticles.AsNoTracking().SingleAsync(row => row.Id == article.Id);

        using (Assert.EnterMultipleScope())
        {
            Assert.That(saved.Slug, Is.EqualTo("developer-update-1"));
            Assert.That(saved.Category, Is.EqualTo(NewsCategory.Announcement));
            Assert.That(saved.AuthorId, Is.EqualTo(article.AuthorId));
            Assert.That(saved.Title, Is.EqualTo("Developer Update #1"));
            Assert.That(saved.Summary, Is.EqualTo("What the team is working on."));
            Assert.That(saved.Body, Is.EqualTo("A new eternal is on the way."));
            Assert.That(saved.PublishedAt, Is.EqualTo(new DateTimeOffset(2026, 10, 1, 12, 0, 0, TimeSpan.Zero)));
            Assert.That(saved.SteamGid, Is.EqualTo("1846651706683120"));
        }
    }

    [Test]
    public async Task NewsArticles_FromTheSameSteamAnnouncement_AreRejected()
    {
        User author = new User { DiscordId = 76561198000000001, Username = "Ravah" };
        _db.NewsArticles.AddRange(
            new NewsArticle { Slug = "patch-notes", Author = author, Title = "Patch Notes", Summary = "", Body = "", SteamGid = "1846651706683120" },
            new NewsArticle { Slug = "patch-notes-2", Author = author, Title = "Patch Notes", Summary = "", Body = "", SteamGid = "1846651706683120" });

        Assert.That(await ViolatedConstraint(), Is.EqualTo("NewsArticles_SteamGid_key"));
    }

    [Test]
    public async Task SeedScript_LoadsTheGame()
    {
        await TestDatabase.SeedAsync(_db);

        Dictionary<string, bool> eternals = await _db.LatestEternalVersions.AsNoTracking().Select(latest => latest.Version).ToDictionaryAsync(version => version.Name, version => version.IsActive);
        Dictionary<string, bool> items = await _db.LatestItemVersions.AsNoTracking().Select(latest => latest.Version).ToDictionaryAsync(version => version.Name, version => version.IsActive);
        IQueryable<AbilityLevel> latestLevels = _db.LatestAbilityVersions.AsNoTracking().SelectMany(latest => latest.Version.Levels);
        AbilityLevel shadowsmoke = await latestLevels.SingleAsync(level => level.AbilityVersion.Name == "Shadowsmoke" && level.Level == 3);
        AbilityMechanic passThrough = await _db.LatestAbilityVersions.AsNoTracking()
            .SelectMany(latest => latest.Version.Mechanics)
            .SingleAsync(mechanic => mechanic.AbilityVersion.Name == "Piercing Shot" && mechanic.Mechanic.Name == "Pass Through");
        List<decimal> unloadCooldowns = await latestLevels
            .SelectMany(level => level.Stats)
            .Where(stat => stat.AbilityLevel.AbilityVersion.Name == "Unload" && stat.Stat.Name == "Cooldown")
            .OrderBy(stat => stat.AbilityLevel.Level)
            .Select(stat => stat.Value)
            .ToListAsync();
        AbilityLevel slashing = await latestLevels.Include(level => level.Attacks).SingleAsync(level => level.AbilityVersion.Name == "Slashing Variation" && level.Level == 1);
        List<string> patches = await _db.Patches.AsNoTracking().OrderBy(patch => patch.ReleasedOn).ThenBy(patch => patch.Id).Select(patch => patch.Version).ToListAsync();
        List<short> potionStacks = await _db.ItemVersions.AsNoTracking()
            .Where(version => version.Item.Slug == "health-potion")
            .OrderBy(version => version.Patch.ReleasedOn)
            .Select(version => version.MaxStackCount)
            .ToListAsync();
        List<string?> twistingThorn = (await _db.AbilityLevels.AsNoTracking()
            .Where(level => level.AbilityVersion.Name == "Twisting Thorn" && level.Level == 1)
            .OrderBy(level => level.AbilityVersion.Patch.ReleasedOn)
            .Select(level => level.Attacks.OrderBy(attack => attack.Sequence).ThenBy(attack => attack.Hit)
                .Select(attack => new AttackValue(attack.Sequence, attack.Hit, attack.Kind, attack.Value, attack.MaxValue, attack.DurationSeconds, attack.IntervalSeconds))
                .ToList())
            .ToListAsync()).Select(DamageFormatter.Format).ToList();
        List<bool> ravahRotation = await _db.EternalVersions.AsNoTracking()
            .Where(version => version.Name == "Ravah")
            .OrderBy(version => version.Patch.ReleasedOn)
            .Select(version => version.IsActive)
            .ToListAsync();

        using (Assert.EnterMultipleScope())
        {
            Assert.That(eternals, Has.Count.EqualTo(12));
            Assert.That(eternals["Ravah"], Is.True);
            Assert.That(eternals["Leodin"], Is.False);
            Assert.That(items, Has.Count.EqualTo(81));
            Assert.That(items["Shadowsmoke Crown"], Is.True);
            Assert.That(items["Coelacanth"], Is.False);
            Assert.That(shadowsmoke.UpgradeEffect, Is.EqualTo("You and your teammates gain 1.5 seconds of invisibility when leaving smoke."));
            Assert.That(passThrough.UnlockedAtLevel, Is.EqualTo(3));
            Assert.That(unloadCooldowns, Is.EqualTo(new[] { 15m, 10m, 10m }));
            Assert.That(DamageFormatter.Format(slashing.Attacks.OrderBy(attack => attack.Sequence).ThenBy(attack => attack.Hit).Select(attack => new AttackValue(attack.Sequence, attack.Hit, attack.Kind, attack.Value)).ToList()), Is.EqualTo("15 / 15 / 10+10"));
            Assert.That(patches.First(), Is.EqualTo("0.16.0"));
            Assert.That(patches.Last(), Is.EqualTo("0.23.0a"));
            Assert.That(potionStacks, Is.EqualTo(new short[] { 3, 4 }));
            Assert.That(twistingThorn, Is.EqualTo(new[] { "10 / 45", "10 / 40" }));
            Assert.That(ravahRotation, Is.EqualTo(new[] { false, true, false, true, true, false, true }));
        }
    }

    private async Task<string?> ViolatedConstraint()
    {
        DbUpdateException? exception = await Assert.ThrowsAsync<DbUpdateException>(() => _db.SaveChangesAsync());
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

    private static Build NewBuild(User author, Patch patch)
    {
        return new()
        {
            Slug = Guid.NewGuid().ToString(),
            Author = author,
            Patch = patch,
            Name = "Shadow Hunter",
            Summary = "Pick targets off from the smoke.",
            Crown = new Item { Slug = "shadowsmoke-crown", GameIdentifier = "item_E04_crown", Slot = ItemSlot.Crown },
            Amulet = new Item { Slug = "stalking-amulet", GameIdentifier = "item_E04_amulet_stealth", Slot = ItemSlot.Amulet },
            FirstWeapon = new Item { Slug = "talonflight-crossbow", GameIdentifier = "item_E04_crossbow", Slot = ItemSlot.Weapon },
            SecondWeapon = new Item { Slug = "ringblade", GameIdentifier = "item_E04_ringblade", Slot = ItemSlot.Weapon },
            Anchor = new Item { Slug = "last-wish", GameIdentifier = "metaAbility_lastwish", Slot = ItemSlot.Anchor },
            Consumable = new Item { Slug = "health-potion", GameIdentifier = "item_consumable_essence_shard", Slot = ItemSlot.Consumable },
            PublishedAt = new DateTimeOffset(2026, 10, 1, 12, 0, 0, TimeSpan.Zero),
        };
    }
}
