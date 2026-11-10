using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Serialization;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Tower.Server.Enums;
using Tower.Server.Models.Entities;
using Tower.Server.Models.Responses;
using Tower.Server.Utilities;
using Tower.Server.Utilities.Cache;

namespace Tower.Server.Tests;

public class EternalsTests
{
    // Reads enums by name, as the API sends them, and refuses numbers so a change back would fail the tests.
    private static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web)
    {
        Converters = { new JsonStringEnumConverter(allowIntegerValues: false) },
    };

    private TowerApiFactory _factory = null!;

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

    // The API reads through its own connection, so these tests commit their rows.
    [TearDown]
    public async Task ResetAsync()
    {
        await _factory.ResetAsync();
    }

    [Test]
    public async Task GetGameData_KeepsServingTheCachedEternals_UntilTheCacheIsCleared()
    {
        await AddVatonAndTsuboAsync();
        using HttpClient client = _factory.CreateClient();
        await GetEternalAsync(client, "vaton");

        using (IServiceScope scope = _factory.Services.CreateScope())
        {
            TowerDbContext db = scope.ServiceProvider.GetRequiredService<TowerDbContext>();
            await db.EternalVersions.Where(version => version.Name == "Vaton").ExecuteUpdateAsync(set => set.SetProperty(version => version.Title, "The Changed"));
        }

        EternalDetails? cached = await GetEternalAsync(client, "vaton");
        _factory.Services.GetRequiredService<GameDataCache>().Invalidate();
        EternalDetails? reloaded = await GetEternalAsync(client, "vaton");

        using (Assert.EnterMultipleScope())
        {
            Assert.That(cached!.Title, Is.EqualTo("The Charlatan"));
            Assert.That(reloaded!.Title, Is.EqualTo("The Changed"));
        }
    }

    [Test]
    public async Task GetGameData_ReturnsEachEternalsLatestVersion_OrderedByName()
    {
        await AddVatonAndTsuboAsync();

        using HttpClient client = _factory.CreateClient();
        GameDataResponse? game = await client.GetFromJsonAsync<GameDataResponse>("/api/system/gamedata", Json);

        Assert.That(game!.Eternals.Select(eternal => (eternal.Slug, eternal.Name, eternal.Title, eternal.IsActive)), Is.EqualTo(new[]
        {
            ("tsubo", "Tsu'bo", "The Last Stray", false),
            ("vaton", "Vaton", "The Charlatan", true),
        }));
    }

    [Test]
    public async Task GetGameData_ReturnsTheEternalsLatestVersion()
    {
        await AddVatonAndTsuboAsync();

        using HttpClient client = _factory.CreateClient();
        EternalDetails? eternal = await GetEternalAsync(client, "tsubo");

        using (Assert.EnterMultipleScope())
        {
            Assert.That(eternal!.Name, Is.EqualTo("Tsu'bo"));
            Assert.That(eternal.Title, Is.EqualTo("The Last Stray"));
            Assert.That(eternal.Description, Is.EqualTo("Lore of The Last Stray."));
            Assert.That(eternal.SetBonusName, Is.EqualTo("Bonus of The Last Stray"));
            Assert.That(eternal.SetBonusDescription, Is.EqualTo("The Last Stray hits harder."));
            Assert.That(eternal.IsActive, Is.False);
        }
    }

    [Test]
    public async Task GetGameData_ReturnsTheEternalsItemsInTheGame_OrderedBySlotThenName()
    {
        await AddVatonAndTsuboAsync();

        using HttpClient client = _factory.CreateClient();
        List<ItemDetails> items = await GetItemsAsync(client, "tsubo");

        using (Assert.EnterMultipleScope())
        {
            Assert.That(items.Select(item => (item.Slug, item.Name, item.Slot, item.Lore)), Is.EqualTo(new[]
            {
                ("ripper-blades", "Ripper Blades", ItemSlot.Weapon, (string?)"Newer lore."),
                ("forefather-crown", "Forefather Crown", ItemSlot.Crown, null),
            }));
            Assert.That(items[0].Abilities.Select(ability => (ability.Name, ability.Description)), Is.EqualTo(new[]
            {
                ("Rip", "Slash."),
                ("Tear", "A Piercing lunge."),
            }));
        }
    }

    [Test]
    public async Task GetGameData_ReturnsEachAbilitysMechanicsAndLevels_InOrder()
    {
        await AddVatonAndTsuboAsync();

        using HttpClient client = _factory.CreateClient();
        List<ItemDetails> items = await GetItemsAsync(client, "tsubo");

        Assert.That(items[0].Abilities[0], Is.EqualTo(new AbilityDetails(
            "Rip",
            "Slash.",
            [
                new AbilityMechanicSummary("AoE", "Area of Effect.", 1),
                new AbilityMechanicSummary("Stun", "Can't act.", 1),
                new AbilityMechanicSummary("Pass Through", "Hits every target in its path.", 3),
            ],
            [
                new AbilityLevelDetails(1, Direct(20m), null, [new AbilityStatValue("AoE Range", Unit.Meters, 1.5m), new AbilityStatValue("Cooldown", Unit.Seconds, 12m)]),
                new AbilityLevelDetails(2, Direct(25m), "Leaves a wound.", [new AbilityStatValue("Cooldown", Unit.Seconds, 10m)]),
            ])).UsingPropertiesComparer());
    }

    [Test]
    public async Task GetGameData_ReturnsTheLatestVersionOfTheEternalsCoreAbility()
    {
        await AddVatonAndTsuboAsync();

        using HttpClient client = _factory.CreateClient();
        EternalDetails? eternal = await GetEternalAsync(client, "tsubo");

        Assert.That(eternal!.Ability, Is.EqualTo(new AbilityDetails(
            "Pack Hunt",
            "Hunt with the pack.",
            [new AbilityMechanicSummary("Bleed", "Loses health over time.", 1)],
            [new AbilityLevelDetails(1, Direct(35m), null, [new AbilityStatValue("Cooldown", Unit.Seconds, 25m)])])).UsingPropertiesComparer());
    }

    [Test]
    public async Task GetGameData_ReturnsNoAbility_WhenTheCoreAbilityHasNoVersion()
    {
        await AddVatonAndTsuboAsync();

        using HttpClient client = _factory.CreateClient();
        EternalDetails? eternal = await GetEternalAsync(client, "vaton");

        Assert.That(eternal!.Ability, Is.Null);
    }

    [Test]
    public async Task GetChangelog_ListsWhatEachPatchChangedAboutTheEternal_ItsAbility_AndItsItems()
    {
        await AddVatonAndTsuboAsync();

        using HttpClient client = _factory.CreateClient();
        List<ChangelogPatch>? changelog = await client.GetFromJsonAsync<List<ChangelogPatch>>("/api/eternals/tsubo/changelog", Json);

        // The earlier patch is the first on record, so it's where the history starts, not a change.
        ChangelogPatch patch = changelog!.Single();
        using (Assert.EnterMultipleScope())
        {
            Assert.That(patch.Version, Is.EqualTo("1.1.0"));
            Assert.That(patch.Subjects.Select(subject => (subject.Kind, subject.Slug, subject.Name)), Is.EqualTo(new[]
            {
                (ChangelogSubjectKind.Eternal, "tsubo", "Tsu'bo"),
                (ChangelogSubjectKind.Ability, "tsubo", "Pack Hunt"),
                (ChangelogSubjectKind.Item, "boom-chakas", "Boom Chakas"),
                (ChangelogSubjectKind.Item, "ripper-blades", "Ripper Blades"),
            }));
            Assert.That(patch.Subjects[2].Changes, Is.EqualTo(new[]
            {
                new Change(ChangeProperty.IsActive, ChangeKind.Changed, null, null, null, [new ChangeValue(null, "true", "false", null)]),
            }).UsingPropertiesComparer());
            Assert.That(patch.Subjects[3].Changes, Is.EqualTo(new[]
            {
                new Change(ChangeProperty.Damage, ChangeKind.Changed, "Tear", null, null, [new ChangeValue(null, "15", "18", null)]),
            }).UsingPropertiesComparer());
        }
    }

    [Test]
    public async Task GetChangelog_DerivesRavahsHistoryFromTheSeed()
    {
        using (IServiceScope scope = _factory.Services.CreateScope())
        {
            TowerDbContext db = scope.ServiceProvider.GetRequiredService<TowerDbContext>();
            await db.Database.OpenConnectionAsync();
            await TestDatabase.SeedAsync(db);
        }

        using HttpClient client = _factory.CreateClient();
        List<ChangelogPatch> changelog = (await client.GetFromJsonAsync<List<ChangelogPatch>>("/api/eternals/ravah/changelog", Json))!;
        Dictionary<string, ChangelogPatch> byVersion = changelog.ToDictionary(patch => patch.Version);

        using (Assert.EnterMultipleScope())
        {
            Assert.That(changelog.Select(patch => patch.Version), Is.EqualTo(new[]
            {
                "0.22.0", "0.21.0f", "0.21.0", "0.20.0", "0.20c", "0.19h", "0.19.0.2", "0.18.0.1", "0.16c",
            }));
            Assert.That(byVersion["0.20.0"].Subjects.Single().Changes.Single(), Is.EqualTo(new Change(
                ChangeProperty.SetBonusDescription,
                ChangeKind.Changed,
                null,
                null,
                null,
                [
                    new ChangeValue(null, null, null,
                    [
                        new TextRun("Ranged damage increased by ", null),
                        new TextRun("20%", ChangeKind.Removed),
                        new TextRun(" ", null),
                        new TextRun("25%", ChangeKind.Added),
                    ]),
                ])).UsingPropertiesComparer());
            Assert.That(byVersion["0.21.0"].Subjects.Single(), Is.EqualTo(new ChangelogSubject(
                ChangelogSubjectKind.Item,
                "ringblade",
                "Ringblade",
                false,
                [new Change(ChangeProperty.Damage, ChangeKind.Changed, "Take Flight", null, null, [new ChangeValue(null, "24", "26", null)])])).UsingPropertiesComparer());
            Assert.That(byVersion["0.19h"].Subjects.Single(), Is.EqualTo(new ChangelogSubject(
                ChangelogSubjectKind.Ability,
                "ravah",
                "The Parliament",
                false,
                [new Change(ChangeProperty.Stat, ChangeKind.Changed, null, "Cooldown", Unit.Seconds, [new ChangeValue(null, "20", "22", null)])])).UsingPropertiesComparer());
        }
    }

    [Test]
    public async Task GetChangelog_ReturnsNotFound_ForAnUnknownSlug()
    {
        await AddVatonAndTsuboAsync();

        using HttpClient client = _factory.CreateClient();
        HttpResponseMessage response = await client.GetAsync("/api/eternals/nobody/changelog");

        Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.NotFound));
    }

    private static async Task<List<ItemDetails>> GetItemsAsync(HttpClient client, string eternalSlug)
    {
        GameDataResponse? game = await client.GetFromJsonAsync<GameDataResponse>("/api/system/gamedata", Json);
        return game!.Items.Where(item => item.EternalSlug == eternalSlug).ToList();
    }

    private static async Task<EternalDetails> GetEternalAsync(HttpClient client, string slug)
    {
        GameDataResponse? game = await client.GetFromJsonAsync<GameDataResponse>("/api/system/gamedata", Json);
        return game!.Eternals.Single(eternal => eternal.Slug == slug);
    }

    // Tsu'bo, his weapon's lore and one of its abilities change in a second patch, which is saved first so its Id is lower,
    // though it's released later. That patch also takes another of his weapons out of the game.
    private async Task AddVatonAndTsuboAsync()
    {
        using IServiceScope scope = _factory.Services.CreateScope();
        TowerDbContext db = scope.ServiceProvider.GetRequiredService<TowerDbContext>();

        Patch later = new Patch { Version = "1.1.0", ReleasedOn = new DateOnly(2026, 11, 1) };
        db.Patches.Add(later);
        await db.SaveChangesAsync();
        Patch earlier = new Patch { Version = "1.0.0", ReleasedOn = new DateOnly(2026, 10, 1) };

        // Saved out of order, so the test also checks the API's ordering.
        Stat cooldown = new Stat { Name = "Cooldown", Unit = Unit.Seconds };
        AbilityVersion rip = NewAbilityVersion(earlier, "Rip", "Slash.");
        rip.Mechanics =
        [
            new AbilityMechanic { Mechanic = new Mechanic { Name = "Stun", Definition = "Can't act." } },
            new AbilityMechanic { Mechanic = new Mechanic { Name = "Pass Through", Definition = "Hits every target in its path." }, UnlockedAtLevel = 3 },
            new AbilityMechanic { Mechanic = new Mechanic { Name = "AoE", Definition = "Area of Effect." } },
        ];
        rip.Levels =
        [
            new AbilityLevel { Level = 2, Attacks = Hit(25m), UpgradeEffect = "Leaves a wound.", Stats = [new AbilityStat { Stat = cooldown, Value = 10m }] },
            new AbilityLevel
            {
                Level = 1,
                Attacks = Hit(20m),
                Stats = [new AbilityStat { Stat = cooldown, Value = 12m }, new AbilityStat { Stat = new Stat { Name = "AoE Range", Unit = Unit.Meters }, Value = 1.5m }],
            },
        ];

        // Tsu'bo's core ability is reworked in the later patch.
        AbilityVersion packHunt = NewAbilityVersion(later, "Pack Hunt", "Hunt with the pack.");
        packHunt.Mechanics = [new AbilityMechanic { Mechanic = new Mechanic { Name = "Bleed", Definition = "Loses health over time." } }];
        packHunt.Levels = [new AbilityLevel { Level = 1, Attacks = Hit(35m), Stats = [new AbilityStat { Stat = cooldown, Value = 25m }] }];

        AbilityVersion lunge = NewAbilityVersion(earlier, "Tear", "A lunge.");
        lunge.Levels = [new AbilityLevel { Level = 1, Attacks = Hit(15m) }];
        AbilityVersion piercingLunge = NewAbilityVersion(later, "Tear", "A Piercing lunge.");
        piercingLunge.Levels = [new AbilityLevel { Level = 1, Attacks = Hit(18m) }];

        db.Eternals.AddRange(
            new Eternal
            {
                Id = 9,
                Slug = "vaton",
                Ability = new Ability(),
                Versions = [NewVersion(earlier, "Vaton", "The Charlatan", "icons/eternal_E09.png", isActive: true)],
                Items = [NewItem("vaton-staff", ItemSlot.Weapon, [NewItemVersion(earlier, "Vaton's Staff")], NewItemAbility(earlier, "Strike"))],
            },
            new Eternal
            {
                Id = 13,
                Slug = "tsubo",
                Ability = new Ability { Versions = [NewAbilityVersion(earlier, "Howl", "Call the pack."), packHunt] },
                Versions =
                [
                    NewVersion(earlier, "Tsu'bo", "The Stray", "icons/eternal_E13.png", isActive: true),
                    NewVersion(later, "Tsu'bo", "The Last Stray", "icons/eternal_E13.png", isActive: false),
                ],
                Items =
                [
                    NewItem("forefather-crown", ItemSlot.Crown, [NewItemVersion(earlier, "Forefather Crown")], NewItemAbility(earlier, "Howl", "Call the pack.")),
                    NewItem(
                        "ripper-blades",
                        ItemSlot.Weapon,
                        [NewItemVersion(earlier, "Ripper Blades", "Older lore."), NewItemVersion(later, "Ripper Blades", "Newer lore.")],
                        new ItemAbility
                        {
                            IsSecondary = true,
                            Ability = new Ability { Versions = [lunge, piercingLunge] },
                        },
                        new ItemAbility { Ability = new Ability { Versions = [rip] } }),
                    NewItem(
                        "boom-chakas",
                        ItemSlot.Weapon,
                        [NewItemVersion(earlier, "Boom Chakas"), NewItemVersion(later, "Boom Chakas", isActive: false)],
                        NewItemAbility(earlier, "Throw")),
                ],
            });
        await db.SaveChangesAsync();
    }

    private static EternalVersion NewVersion(Patch patch, string name, string title, string iconPath, bool isActive)
    {
        return new()
        {
            Patch = patch,
            Name = name,
            Title = title,
            Description = $"Lore of {title}.",
            IconPath = iconPath,
            SetBonusName = $"Bonus of {title}",
            SetBonusDescription = $"{title} hits harder.",
            IsActive = isActive,
        };
    }

    private static Item NewItem(string slug, ItemSlot slot, List<ItemVersion> versions, params ItemAbility[] abilities)
    {
        return new()
        {
            Slug = slug,
            GameIdentifier = $"item_{slug}",
            Slot = slot,
            Versions = versions,
            Abilities = [.. abilities],
        };
    }

    private static ItemVersion NewItemVersion(Patch patch, string name, string? lore = null, bool isActive = true)
    {
        return new()
        {
            Patch = patch,
            Name = name,
            Lore = lore,
            IconPath = "icons/item.png",
            IsActive = isActive,
        };
    }

    private static ItemAbility NewItemAbility(Patch patch, string name, string description = "Does a thing.")
    {
        return new() { Ability = new Ability { Versions = [NewAbilityVersion(patch, name, description)] } };
    }

    private static List<AbilityAttack> Hit(decimal value)
    {
        return [new AbilityAttack { Sequence = 1, Hit = 1, Kind = DamageKind.Direct, Value = value }];
    }

    private static List<AttackValue> Direct(decimal value)
    {
        return [new AttackValue(1, 1, DamageKind.Direct, value)];
    }

    private static AbilityVersion NewAbilityVersion(Patch patch, string name, string description)
    {
        return new()
        {
            Patch = patch,
            Name = name,
            Description = description,
            IconPath = "icons/ability.png",
        };
    }
}
