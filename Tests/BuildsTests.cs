using System.Net;
using System.Net.Http.Json;
using System.Security.Claims;
using System.Text.Json;
using System.Text.Json.Serialization;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Options;
using Tower.Server.Enums;
using Tower.Server.Models.Entities;
using Tower.Server.Models.Responses;
using Tower.Server.Utilities;
using Tower.Server.Utilities.Auth;
using Tower.Server.Utilities.Cache;

namespace Tower.Server.Tests;

public class BuildsTests
{
    private static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web)
    {
        Converters = { new JsonStringEnumConverter(allowIntegerValues: false) },
    };

    private static readonly DateTimeOffset Morning = new(2026, 10, 1, 9, 0, 0, TimeSpan.Zero);
    /// <summary>How long the first page of a ranked list is held; it expires on a boundary of this.</summary>
    private static readonly TimeSpan PageSlot = TimeSpan.FromMinutes(30);

    // The seed's latest patch, which a build is locked to when it's saved.
    private const string CurrentPatch = "0.23.0a";

    private TowerApiFactory _factory = null!;

    // Builds need items with versions, so the game is seeded once and only builds and users are cleared between tests.
    [OneTimeSetUp]
    public async Task CreateFactoryAsync()
    {
        _factory = new TowerApiFactory();
        using IServiceScope scope = _factory.Services.CreateScope();
        TowerDbContext db = scope.ServiceProvider.GetRequiredService<TowerDbContext>();
        await db.Database.OpenConnectionAsync();
        await TestDatabase.SeedAsync(db);
    }

    [OneTimeTearDown]
    public async Task DisposeFactoryAsync()
    {
        await _factory.ResetAsync();
        _factory.Dispose();
    }

    // The API reads and writes through its own connection, so these tests commit their rows.
    [TearDown]
    public async Task DeleteBuildsAndUsersAsync()
    {
        using IServiceScope scope = _factory.Services.CreateScope();
        TowerDbContext db = scope.ServiceProvider.GetRequiredService<TowerDbContext>();
        await db.Builds.ExecuteDeleteAsync();
        // TowerHub's own accounts come from the migrations, so they stay.
        await db.Users.Where(user => user.DiscordId > 2).ExecuteDeleteAsync();
        _factory.Services.GetRequiredService<ContentCache>().Invalidate();
    }

    [Test]
    public async Task GetPage_ListsTheNewestFirst_AMatchingPageAtATime_WithTheTotal()
    {
        User author = await AddUserAsync("Ravah");
        await AddBuildAsync(author, CurrentPatch, name: "Oldest", publishedAt: Morning);
        await AddBuildAsync(author, CurrentPatch, name: "Middle", publishedAt: Morning.AddDays(1));
        await AddBuildAsync(author, CurrentPatch, name: "Newest", publishedAt: Morning.AddDays(2));
        using HttpClient client = CreateClient();

        PagedResults<BuildSummary>? first = await client.GetFromJsonAsync<PagedResults<BuildSummary>>("/api/builds?pageSize=2", Json);
        PagedResults<BuildSummary>? second = await client.GetFromJsonAsync<PagedResults<BuildSummary>>("/api/builds?page=2&pageSize=2", Json);

        using (Assert.EnterMultipleScope())
        {
            Assert.That(first!.Items.Select(build => build.Name), Is.EqualTo(new[] { "Newest", "Middle" }));
            Assert.That(second!.Items.Select(build => build.Name), Is.EqualTo(new[] { "Oldest" }));
            Assert.That(first.Total, Is.EqualTo(3));
            Assert.That(second.Total, Is.EqualTo(3));
        }
    }

    [Test]
    public async Task GetPage_ReadsEachBuildsItems_AsOfItsPatch()
    {
        User author = await AddUserAsync("Ravah");
        await AddBuildAsync(author, "0.19.0.2", tags: [Tag.Nuker, Tag.Mobile], name: "Old", publishedAt: Morning);
        await AddBuildAsync(author, CurrentPatch, name: "Current", publishedAt: Morning.AddDays(1));
        using HttpClient client = CreateClient();

        PagedResults<BuildSummary>? results = await client.GetFromJsonAsync<PagedResults<BuildSummary>>("/api/builds", Json);
        BuildSummary current = results!.Items[0];
        BuildSummary old = results.Items[1];

        using (Assert.EnterMultipleScope())
        {
            Assert.That(old.Author, Is.EqualTo("Ravah"));
            Assert.That(old.Tags, Is.EqualTo(new[] { Tag.Mobile, Tag.Nuker }));
            Assert.That(old.Items.Select(item => item.Slug), Is.EqualTo(new[] { "shadowsmoke-crown", "stalking-amulet", "talonflight-crossbow", "ringblade", "last-wish", "health-potion" }));
            Assert.That(current.Items.Select(item => item.Slug), Is.EqualTo(old.Items.Select(item => item.Slug)));
            Assert.That(old.SetBonuses.Select(bonus => bonus.EternalSlug), Is.EqualTo(new[] { "ravah" }));
        }
    }

    [Test]
    public async Task GetPage_KeepsBuildsWhoseNameContainsTheSearch_IgnoringCase()
    {
        User author = await AddUserAsync("Ravah");
        await AddBuildAsync(author, CurrentPatch, name: "Shadow Hunter");
        await AddBuildAsync(author, CurrentPatch, name: "Tank");
        using HttpClient client = CreateClient();

        PagedResults<BuildSummary>? results = await client.GetFromJsonAsync<PagedResults<BuildSummary>>("/api/builds?search=%20HUNT%20", Json);

        Assert.That(results!.Items.Select(build => build.Name), Is.EqualTo(new[] { "Shadow Hunter" }));
    }

    [Test]
    public async Task GetPage_KeepsBuildsWithEveryTagChosen()
    {
        User author = await AddUserAsync("Ravah");
        await AddBuildAsync(author, CurrentPatch, name: "Both", tags: [Tag.Nuker, Tag.Mobile]);
        await AddBuildAsync(author, CurrentPatch, name: "One", tags: [Tag.Nuker]);
        await AddBuildAsync(author, CurrentPatch, name: "None");
        using HttpClient client = CreateClient();

        PagedResults<BuildSummary>? one = await client.GetFromJsonAsync<PagedResults<BuildSummary>>("/api/builds?tags=Nuker", Json);
        PagedResults<BuildSummary>? both = await client.GetFromJsonAsync<PagedResults<BuildSummary>>("/api/builds?tags=Nuker&tags=Mobile", Json);

        using (Assert.EnterMultipleScope())
        {
            Assert.That(one!.Items.Select(build => build.Name), Is.EquivalentTo(new[] { "Both", "One" }));
            Assert.That(both!.Items.Select(build => build.Name), Is.EqualTo(new[] { "Both" }));
        }
    }

    [Test]
    public async Task GetPage_KeepsBuildsWithAnItemOfTheEternal()
    {
        User author = await AddUserAsync("Ravah");
        await AddBuildAsync(author, CurrentPatch);
        using HttpClient client = CreateClient();

        PagedResults<BuildSummary>? ravah = await client.GetFromJsonAsync<PagedResults<BuildSummary>>("/api/builds?eternal=ravah", Json);
        PagedResults<BuildSummary>? unknown = await client.GetFromJsonAsync<PagedResults<BuildSummary>>("/api/builds?eternal=nobody", Json);

        using (Assert.EnterMultipleScope())
        {
            Assert.That(ravah!.Total, Is.EqualTo(1));
            Assert.That(unknown!.Total, Is.Zero);
        }
    }

    [Test]
    public async Task GetPage_KeepsBuildsThatUseTheItem()
    {
        User author = await AddUserAsync("Ravah");
        await AddBuildAsync(author, CurrentPatch);
        using HttpClient client = CreateClient();

        PagedResults<BuildSummary>? ringblade = await client.GetFromJsonAsync<PagedResults<BuildSummary>>("/api/builds?item=ringblade", Json);
        PagedResults<BuildSummary>? unknown = await client.GetFromJsonAsync<PagedResults<BuildSummary>>("/api/builds?item=nobody", Json);

        using (Assert.EnterMultipleScope())
        {
            Assert.That(ringblade!.Total, Is.EqualTo(1));
            Assert.That(unknown!.Total, Is.Zero);
        }
    }

    [Test]
    public async Task GetPage_KeepsTheAuthorsBuilds_IgnoringCase()
    {
        await AddBuildAsync(await AddUserAsync("Ravah"), CurrentPatch, name: "Shadow Hunter");
        await AddBuildAsync(await AddUserAsync("Vaton"), CurrentPatch, name: "Tank");
        using HttpClient client = CreateClient();

        PagedResults<BuildSummary>? results = await client.GetFromJsonAsync<PagedResults<BuildSummary>>("/api/builds?author=%20RAVAH%20", Json);

        using (Assert.EnterMultipleScope())
        {
            Assert.That(results!.Items.Select(build => build.Name), Is.EqualTo(new[] { "Shadow Hunter" }));
            Assert.That(results.Total, Is.EqualTo(1));
        }
    }

    [Test]
    public async Task GetAuthors_ListsEveryoneWhoPublishedABuild_OnceEach_Alphabetically_StartingWithTheSearch()
    {
        User vaton = await AddUserAsync("Vaton");
        await AddBuildAsync(vaton, CurrentPatch);
        await AddBuildAsync(vaton, CurrentPatch);
        await AddBuildAsync(await AddUserAsync("Ravah"), CurrentPatch);
        await AddUserAsync("Wanderer");
        using HttpClient client = CreateClient();

        List<string>? all = await client.GetFromJsonAsync<List<string>>("/api/builds/authors", Json);
        List<string>? found = await client.GetFromJsonAsync<List<string>>("/api/builds/authors?search=%20RA%20", Json);
        List<string>? middle = await client.GetFromJsonAsync<List<string>>("/api/builds/authors?search=av", Json);

        using (Assert.EnterMultipleScope())
        {
            Assert.That(all, Is.EqualTo(new[] { "Ravah", "Vaton" }));
            Assert.That(found, Is.EqualTo(new[] { "Ravah" }));
            Assert.That(middle, Is.Empty);
        }
    }

    [Test]
    public async Task GetAuthors_SuggestsAtMostTen()
    {
        for (int index = 0; index < 11; index++)
        {
            await AddBuildAsync(await AddUserAsync($"Author{index:D2}"), CurrentPatch);
        }

        using HttpClient client = CreateClient();

        List<string>? authors = await client.GetFromJsonAsync<List<string>>("/api/builds/authors", Json);

        Assert.That(authors, Is.EqualTo(Enumerable.Range(0, 10).Select(index => $"Author{index:D2}")));
    }

    [Test]
    public async Task GetPage_SortsByTrending_TheMostRatingsAndCommentsInTheLastWeekFirst_ThenTheNewest()
    {
        User author = await AddUserAsync("Ravah");
        DateTimeOffset now = _factory.Clock.GetUtcNow();
        await AddBuildAsync(author, CurrentPatch, name: "Quiet", publishedAt: Morning.AddDays(3));
        int stale = await AddBuildAsync(author, CurrentPatch, name: "Busy last month", publishedAt: Morning.AddDays(2));
        int rated = await AddBuildAsync(author, CurrentPatch, name: "Rated", publishedAt: Morning.AddDays(1));
        int busy = await AddBuildAsync(author, CurrentPatch, name: "Busy", publishedAt: Morning);
        await AddRatingsAsync(stale, now.AddDays(-8), 5, 5, 5);
        await AddCommentsAsync(stale, author, now.AddDays(-30));
        await AddRatingsAsync(rated, now.AddDays(-6), 1);
        await AddRatingsAsync(busy, now.AddDays(-1), 4);
        await AddCommentsAsync(busy, author, now.AddHours(-1));
        using HttpClient client = CreateClient();

        PagedResults<BuildSummary>? results = await client.GetFromJsonAsync<PagedResults<BuildSummary>>("/api/builds?sort=trending", Json);

        Assert.That(results!.Items.Select(build => build.Name), Is.EqualTo(new[] { "Busy", "Rated", "Quiet", "Busy last month" }));
    }

    [Test]
    public async Task GetPage_ServesTheCachedFirstPageOfTrending_For30Minutes()
    {
        User author = await AddUserAsync("Ravah");
        DateTimeOffset now = _factory.Clock.GetUtcNow();
        int quiet = await AddBuildAsync(author, CurrentPatch, name: "Quiet", publishedAt: Morning.AddDays(1));
        int busy = await AddBuildAsync(author, CurrentPatch, name: "Busy", publishedAt: Morning);
        await AddRatingsAsync(busy, now, 4);
        using HttpClient client = CreateClient();
        _factory.Clock.AlignTo(PageSlot);
        await GetTrendingNamesAsync(client);

        await AddRatingsAsync(quiet, now, 5, 5);
        List<string> whileCached = await GetTrendingNamesAsync(client);
        _factory.Clock.Advance(TimeSpan.FromMinutes(30) - TimeSpan.FromSeconds(1));
        List<string> justBeforeExpiry = await GetTrendingNamesAsync(client);
        _factory.Clock.Advance(TimeSpan.FromSeconds(1));
        List<string> afterExpiry = await GetTrendingNamesAsync(client);

        using (Assert.EnterMultipleScope())
        {
            Assert.That(whileCached, Is.EqualTo(new[] { "Busy", "Quiet" }));
            Assert.That(justBeforeExpiry, Is.EqualTo(new[] { "Busy", "Quiet" }));
            Assert.That(afterExpiry, Is.EqualTo(new[] { "Quiet", "Busy" }));
        }
    }

    // Replicas fill a page at different times in its slot, so it ranks as of the slot's start rather than of the fill.
    [Test]
    public async Task GetPage_RanksTheCachedPageOfTrending_AsOfTheStartOfItsSlot()
    {
        User author = await AddUserAsync("Ravah");
        _factory.Clock.AlignTo(PageSlot);
        DateTimeOffset slotStart = _factory.Clock.SlotStart(PageSlot);
        _factory.Clock.Advance(TimeSpan.FromMinutes(10));
        await AddBuildAsync(author, CurrentPatch, name: "Newer", publishedAt: Morning.AddDays(1));
        int older = await AddBuildAsync(author, CurrentPatch, name: "Older", publishedAt: Morning);
        // In the week before the slot began, but not the week before the fill ten minutes later.
        await AddRatingsAsync(older, slotStart - Ranking.TrendingWindow + TimeSpan.FromMinutes(5), 4);
        using HttpClient client = CreateClient();

        List<string> names = await GetTrendingNamesAsync(client);

        Assert.That(names, Is.EqualTo(new[] { "Older", "Newer" }));
    }

    // Fewer than five ratings go after the rest, so one 5 can't lead. The same average goes to the most ratings.
    [Test]
    public async Task GetPage_SortsByTop_TheHighestAverageOfFiveRatingsOrMoreFirst()
    {
        User author = await AddUserAsync("Ravah");
        DateTimeOffset now = _factory.Clock.GetUtcNow();
        await AddBuildAsync(author, CurrentPatch, name: "Unrated", publishedAt: Morning.AddDays(4));
        int once = await AddBuildAsync(author, CurrentPatch, name: "Loved once", publishedAt: Morning.AddDays(3));
        int good = await AddBuildAsync(author, CurrentPatch, name: "Good", publishedAt: Morning.AddDays(2));
        int popular = await AddBuildAsync(author, CurrentPatch, name: "Good and popular", publishedAt: Morning.AddDays(1));
        int great = await AddBuildAsync(author, CurrentPatch, name: "Great", publishedAt: Morning);
        await AddRatingsAsync(once, now, 5);
        await AddRatingsAsync(good, now, 4, 4, 5);
        await AddRatingsAsync(popular, now, 4, 4, 5, 4, 4, 5);
        await AddRatingsAsync(great, now, 5, 5, 5, 4, 4);
        using HttpClient client = CreateClient();

        PagedResults<BuildSummary>? results = await client.GetFromJsonAsync<PagedResults<BuildSummary>>("/api/builds?sort=top", Json);

        Assert.That(results!.Items.Select(build => build.Name), Is.EqualTo(new[] { "Great", "Good and popular", "Loved once", "Good", "Unrated" }));
    }

    [Test]
    public async Task Get_Returns404_ForAnUnknownBuild()
    {
        using HttpClient client = CreateClient();

        using HttpResponseMessage response = await client.GetAsync("/api/builds/999999");

        Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.NotFound));
    }

    [Test]
    public async Task Get_ReturnsTheBuild_WithItsItemsAsTheyWereInItsPatch_ThatNoOneSignedOutCanEdit()
    {
        User author = await AddUserAsync("Ravah");
        int id = await AddBuildAsync(author, "0.19.0.2", tags: [Tag.Nuker, Tag.Mobile]);
        using HttpClient client = CreateClient();

        BuildDetails? build = await client.GetFromJsonAsync<BuildDetails>(await UrlOfAsync(id), Json);
        ItemDetails potion = build!.Loadout.Consumable;

        using (Assert.EnterMultipleScope())
        {
            Assert.That(build.Name, Is.EqualTo("Shadow Hunter"));
            Assert.That(build.Summary, Is.EqualTo("Pick targets off\nfrom the smoke."));
            Assert.That(build.Author, Is.EqualTo("Ravah"));
            Assert.That(build.Tags, Is.EqualTo(new[] { Tag.Mobile, Tag.Nuker }));
            Assert.That(build.Patch, Is.EqualTo("0.19.0.2"));
            Assert.That(build.PublishedAt, Is.EqualTo(Morning));
            Assert.That(build.UpdatedAt, Is.Null);
            Assert.That(build.CanEdit, Is.False);
            Assert.That(build.Loadout.Crown.Slug, Is.EqualTo("shadowsmoke-crown"));
            Assert.That(build.Loadout.Amulet.Slug, Is.EqualTo("stalking-amulet"));
            Assert.That(build.Loadout.FirstWeapon.Slug, Is.EqualTo("talonflight-crossbow"));
            Assert.That(build.Loadout.SecondWeapon.Slug, Is.EqualTo("ringblade"));
            Assert.That(build.Loadout.Anchor.Slug, Is.EqualTo("last-wish"));
            Assert.That(build.Loadout.Crown.EternalSlug, Is.EqualTo("ravah"));
            // Health Potion stacked to 3 and healed 150 until 0.20c.
            Assert.That(potion.Slug, Is.EqualTo("health-potion"));
            Assert.That(potion.MaxStackCount, Is.EqualTo(3));
            Assert.That(potion.Abilities.Single().Levels.Single().Stats.Single(stat => stat.Name == "Healing").Value, Is.EqualTo(150m));
        }
    }

    // Ravah's set bonus changed in 0.20.0, but the build has only her crown.
    [Test]
    public async Task Get_ServesTheCachedBuild_For1Hour()
    {
        int id = await AddBuildAsync(await AddUserAsync("Ravah"), CurrentPatch, name: "Cached");
        using HttpClient client = CreateClient();
        await GetNameAsync(client, id);

        await SetNameAsync(id, "Edited");
        string whileCached = await GetNameAsync(client, id);
        _factory.Clock.Advance(TimeSpan.FromHours(1) - TimeSpan.FromMinutes(1));
        string justBeforeExpiry = await GetNameAsync(client, id);
        _factory.Clock.Advance(TimeSpan.FromMinutes(1));
        string afterExpiry = await GetNameAsync(client, id);

        using (Assert.EnterMultipleScope())
        {
            Assert.That(whileCached, Is.EqualTo("Cached"));
            Assert.That(justBeforeExpiry, Is.EqualTo("Cached"));
            Assert.That(afterExpiry, Is.EqualTo("Edited"));
        }
    }

    [Test]
    public async Task Get_CachesUpToTheCapacity_DroppingTheLeastRecentlyRead()
    {
        const int capacity = 3;
        using WebApplicationFactory<Program> small = _factory.WithWebHostBuilder(builder => builder.UseSetting("Cache:Builds:Capacity", capacity.ToString()));
        User author = await AddUserAsync("Ravah");
        List<int> ids = [];
        for (int number = 0; number <= capacity; number++)
        {
            ids.Add(await AddBuildAsync(author, CurrentPatch, name: "Original"));
        }

        using HttpClient client = small.CreateClient();
        foreach (int id in ids.Take(capacity))
        {
            await GetNameAsync(client, id);
        }

        // Reading the first build again leaves the second the least recently read, so reading one more drops it.
        await GetNameAsync(client, ids[0]);
        await GetNameAsync(client, ids[capacity]);
        await SetNameAsync(ids[0], "Edited");
        await SetNameAsync(ids[1], "Edited");

        using (Assert.EnterMultipleScope())
        {
            Assert.That(await GetNameAsync(client, ids[0]), Is.EqualTo("Original"));
            Assert.That(await GetNameAsync(client, ids[1]), Is.EqualTo("Edited"));
        }
    }

    [Test]
    public async Task Get_LeavesOutASetBonus_ThatOnlyOneItemBelongsTo()
    {
        int id = await AddBuildAsync(await AddUserAsync("Ravah"), "0.19.0.2", amulet: "slide-amulet", firstWeapon: "great-sword", secondWeapon: "bow");
        using HttpClient client = CreateClient();

        BuildDetails? build = await client.GetFromJsonAsync<BuildDetails>(await UrlOfAsync(id), Json);

        Assert.That(build!.SetBonuses, Is.Empty);
        Assert.That(build.Changes.Select(subject => subject.Kind), Has.None.EqualTo(ChangelogSubjectKind.Eternal));
    }

    // Ravah's set bonus went from 20% to 25% in 0.20.0, and the build has three of her items.
    [Test]
    public async Task Get_ListsTheSetBonus_OfAnEternalWithTwoItemsOrMore_AsItWasInItsPatch()
    {
        User author = await AddUserAsync("Ravah");
        int oldId = await AddBuildAsync(author, "0.19.0.2");
        int currentId = await AddBuildAsync(author, CurrentPatch);
        using HttpClient client = CreateClient();

        BuildDetails? old = await client.GetFromJsonAsync<BuildDetails>(await UrlOfAsync(oldId), Json);
        BuildDetails? current = await client.GetFromJsonAsync<BuildDetails>(await UrlOfAsync(currentId), Json);
        BuildSetBonus oldBonus = old!.SetBonuses.Single();
        BuildSetBonus currentBonus = current!.SetBonuses.Single();

        using (Assert.EnterMultipleScope())
        {
            Assert.That(oldBonus.EternalSlug, Is.EqualTo("ravah"));
            Assert.That(oldBonus.EternalName, Is.EqualTo("Ravah"));
            Assert.That(oldBonus.Name, Is.EqualTo(currentBonus.Name));
            Assert.That(oldBonus.Description, Does.Contain("20%"));
            Assert.That(currentBonus.Description, Does.Contain("25%"));
        }
    }

    [Test]
    public async Task Get_ListsWhatChangedSinceItsPatch_ItemsFirst_ThenSetBonuses()
    {
        int id = await AddBuildAsync(await AddUserAsync("Ravah"), "0.19.0.2");
        using HttpClient client = CreateClient();

        BuildDetails? build = await client.GetFromJsonAsync<BuildDetails>(await UrlOfAsync(id), Json);
        ChangelogSubject potion = build!.Changes.Single(subject => subject.Slug == "health-potion");
        ChangelogSubject ravah = build.Changes.Single(subject => subject.Kind == ChangelogSubjectKind.Eternal);

        using (Assert.EnterMultipleScope())
        {
            Assert.That(potion, Is.EqualTo(new ChangelogSubject(
                ChangelogSubjectKind.Item,
                "health-potion",
                "Health Potion",
                false,
                [
                    new Change(ChangeProperty.MaxStackCount, ChangeKind.Changed, null, null, null, [new ChangeValue(null, "3", "4", null)]),
                    new Change(ChangeProperty.Stat, ChangeKind.Changed, null, "Healing", Unit.Points, [new ChangeValue(null, "150", "125", null)]),
                ])).UsingPropertiesComparer());
            // Ravah's set bonus went from 20% to 25% in 0.20.0.
            Assert.That(ravah.Slug, Is.EqualTo("ravah"));
            Assert.That(ravah.Changes.Single().Property, Is.EqualTo(ChangeProperty.SetBonusDescription));
            Assert.That(build.Changes.Last(), Is.SameAs(ravah));
            Assert.That(build.UnavailableItems, Is.Empty);
        }
    }

    [Test]
    public async Task Get_HasNoChanges_WhenTheBuildIsLockedToTheCurrentPatch()
    {
        int id = await AddBuildAsync(await AddUserAsync("Ravah"), CurrentPatch);
        using HttpClient client = CreateClient();

        BuildDetails? build = await client.GetFromJsonAsync<BuildDetails>(await UrlOfAsync(id), Json);

        using (Assert.EnterMultipleScope())
        {
            Assert.That(build!.Changes, Is.Empty);
            Assert.That(build.UnavailableItems, Is.Empty);
        }
    }

    [Test]
    public async Task Get_ListsTheItemsThatAreNoLongerInTheGame()
    {
        int id = await AddBuildAsync(await AddUserAsync("Ravah"), CurrentPatch, amulet: "coelacanth");
        using HttpClient client = CreateClient();

        BuildDetails? build = await client.GetFromJsonAsync<BuildDetails>(await UrlOfAsync(id), Json);

        using (Assert.EnterMultipleScope())
        {
            Assert.That(build!.UnavailableItems, Is.EqualTo(new[] { "Coelacanth" }));
            Assert.That(build.Changes, Is.Empty);
        }
    }

    // Leodin left rotation in 0.21.0f, but his items stayed in the game.
    [Test]
    public async Task Get_ListsTheItemsOfEternalsOutOfRotation_WithoutCountingThemAsChanged()
    {
        int id = await AddBuildAsync(await AddUserAsync("Ravah"), "0.20.0", firstWeapon: "eclipse-hammer", secondWeapon: "glint-spear");
        using HttpClient client = CreateClient();

        BuildDetails? build = await client.GetFromJsonAsync<BuildDetails>(await UrlOfAsync(id), Json);

        using (Assert.EnterMultipleScope())
        {
            Assert.That(build!.UnavailableItems, Is.Empty);
            Assert.That(build.OutOfRotationItems, Has.Count.EqualTo(2));
            Assert.That(build.Changes.SelectMany(subject => subject.Changes).Select(change => change.Property), Has.None.EqualTo(ChangeProperty.IsActive));
        }
    }

    [TestCase(Role.User, false, true)]
    [TestCase(Role.User, true, false)]
    [TestCase(Role.Admin, true, false)]
    public async Task Get_SaysWhetherTheAuthorCanEdit(Role role, bool isBanned, bool canEdit)
    {
        User author = await AddUserAsync("Ravah", role, isBanned);
        int id = await AddBuildAsync(author, CurrentPatch);
        using HttpClient client = CreateClient(author);

        BuildDetails? build = await client.GetFromJsonAsync<BuildDetails>(await UrlOfAsync(id), Json);

        Assert.That(build?.CanEdit, Is.EqualTo(canEdit));
    }

    [TestCase(Role.Creator, false)]
    [TestCase(Role.Admin, true)]
    public async Task Get_LetsOnlyAnAdminEditSomeoneElsesBuild(Role role, bool canEdit)
    {
        int id = await AddBuildAsync(await AddUserAsync("Ravah"), CurrentPatch);
        using HttpClient client = CreateClient(await AddUserAsync("Vaton", role));

        BuildDetails? build = await client.GetFromJsonAsync<BuildDetails>(await UrlOfAsync(id), Json);

        Assert.That(build?.CanEdit, Is.EqualTo(canEdit));
    }

    [Test]
    public async Task Create_PublishesTheBuildNow_LockedToTheCurrentPatch_ForAnyUserWithAUsername()
    {
        User author = await AddUserAsync("Ravah", Role.User);
        using HttpClient client = CreateClient(author);

        using HttpResponseMessage response = await client.PostAsJsonAsync("/api/builds", NewBuild(
            name: "  Shadow Hunter  ",
            summary: "\n Pick targets off\nfrom the smoke. \n",
            tags: ["Utility", "Frontline", "Utility"]));
        BuildDetails? created = await response.Content.ReadFromJsonAsync<BuildDetails>(Json);
        BuildDetails? read = await client.GetFromJsonAsync<BuildDetails>(response.Headers.Location!.ToString(), Json);

        using (Assert.EnterMultipleScope())
        {
            Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.Created));
            Assert.That(created?.Name, Is.EqualTo("Shadow Hunter"));
            Assert.That(created?.Summary, Is.EqualTo("Pick targets off\nfrom the smoke."));
            Assert.That(created?.Author, Is.EqualTo("Ravah"));
            Assert.That(created?.Tags, Is.EqualTo(new[] { Tag.Frontline, Tag.Utility }));
            Assert.That(created?.Patch, Is.EqualTo(CurrentPatch));
            Assert.That(created?.Loadout.FirstWeapon.Slug, Is.EqualTo("talonflight-crossbow"));
            Assert.That(created?.Loadout.Consumable.MaxStackCount, Is.EqualTo(4));
            Assert.That(created?.Changes, Is.Empty);
            Assert.That(created?.PublishedAt, Is.EqualTo(_factory.Clock.GetUtcNow()).Within(TimeSpan.FromMinutes(1)));
            Assert.That(created?.UpdatedAt, Is.Null);
            Assert.That(created?.CanEdit, Is.True);
            Assert.That(read, Is.EqualTo(created).UsingPropertiesComparer());
        }
    }

    [Test]
    public async Task Create_Returns401_WhenNoOneIsSignedIn()
    {
        using HttpClient client = CreateClient();

        using HttpResponseMessage response = await client.PostAsJsonAsync("/api/builds", NewBuild());

        Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.Unauthorized));
    }

    [TestCase("Ravah", true)]
    [TestCase(null, false)]
    public async Task Create_Returns404_WithNoReason_ForABannedUser_OrOneWithNoUsername(string? username, bool isBanned)
    {
        using HttpClient client = CreateClient(await AddUserAsync(username, Role.User, isBanned));

        using HttpResponseMessage response = await client.PostAsJsonAsync("/api/builds", NewBuild());
        JsonElement problem = await response.Content.ReadFromJsonAsync<JsonElement>();

        using (Assert.EnterMultipleScope())
        {
            Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.NotFound));
            Assert.That(problem.TryGetProperty("detail", out _), Is.False);
        }
    }

    [TestCase("crownSlug", "stalking-amulet", "Stalking Amulet isn't a crown.")]
    [TestCase("amuletSlug", "shadowsmoke-crown", "Shadowsmoke Crown isn't an amulet.")]
    [TestCase("secondWeaponSlug", "last-wish", "Last Wish isn't a weapon.")]
    [TestCase("anchorSlug", "health-potion", "Health Potion isn't an anchor.")]
    [TestCase("consumableSlug", "last-wish", "Last Wish isn't a healing consumable.")]
    [TestCase("amuletSlug", "coelacanth", "Coelacanth isn't in the game.")]
    [TestCase("crownSlug", "nothing", "That item doesn't exist.")]
    [TestCase("secondWeaponSlug", "talonflight-crossbow", "A build can't have the same weapon twice.")]
    public async Task Create_Returns400_UnlessEachItemIsInItsSlot_AndInTheGame(string field, string slug, string detail)
    {
        using HttpClient client = CreateClient(await AddUserAsync("Ravah"));
        Dictionary<string, object?> build = NewBuild();
        build[field] = slug;

        using HttpResponseMessage response = await client.PostAsJsonAsync("/api/builds", build);

        using (Assert.EnterMultipleScope())
        {
            Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.BadRequest));
            Assert.That(await DetailOfAsync(response), Is.EqualTo(detail));
        }
    }

    // Leodin is out of rotation, but his items are still in the game.
    [TestCase("![Shot](https://example.com/shot.png)")]
    [TestCase("![The map](/images/map.webp)")]
    [TestCase("[Arkheron](https://www.arkheron.com)")]
    [TestCase("[Arkheron](arkheron.com)")]
    [TestCase("See www.arkheron.com")]
    public async Task Create_Returns404_WithNoReason_ForARegularUsersRichMarkdown(string summary)
    {
        using HttpClient client = CreateClient(await AddUserAsync("Ravah", Role.User));

        using HttpResponseMessage response = await client.PostAsJsonAsync("/api/builds", NewBuild(summary: summary));
        JsonElement problem = await response.Content.ReadFromJsonAsync<JsonElement>();
        PagedResults<BuildSummary>? results = await client.GetFromJsonAsync<PagedResults<BuildSummary>>("/api/builds", Json);

        using (Assert.EnterMultipleScope())
        {
            Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.NotFound));
            Assert.That(problem.TryGetProperty("detail", out _), Is.False);
            Assert.That(results!.Items, Is.Empty);
        }
    }

    [TestCase(Role.Creator)]
    [TestCase(Role.Admin)]
    public async Task Create_LetsACreatorOrAdminUseRichMarkdown(Role role)
    {
        const string summary = "![Shot](https://example.com/shot.png)\n\n[Arkheron](https://www.arkheron.com)";
        using HttpClient client = CreateClient(await AddUserAsync("Ravah", role));

        using HttpResponseMessage response = await client.PostAsJsonAsync("/api/builds", NewBuild(summary: summary));
        BuildDetails? created = await response.Content.ReadFromJsonAsync<BuildDetails>(Json);

        using (Assert.EnterMultipleScope())
        {
            Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.Created));
            Assert.That(created?.Summary, Is.EqualTo(summary));
        }
    }

    [Test]
    [TestCase("Read [Ravah](/eternals/ravah) first.")]
    [TestCase("Use @item:ringblade first.")]
    [TestCase("Try @build:ravah-tank")]
    public async Task Create_LetsARegularUserLinkWithinThisSiteAndEmbed(string summary)
    {
        using HttpClient client = CreateClient(await AddUserAsync("Ravah", Role.User));

        using HttpResponseMessage response = await client.PostAsJsonAsync("/api/builds", NewBuild(summary: summary));

        Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.Created));
    }

    [Test]
    public async Task Update_Returns404_ForARegularUsersRichMarkdown_AndChangesNothing()
    {
        User author = await AddUserAsync("Ravah", Role.User);
        int id = await AddBuildAsync(author, "0.19.0.2");
        using HttpClient client = CreateClient(author);

        using HttpResponseMessage response = await client.PutAsJsonAsync($"/api/builds/{id}", NewBuild(summary: "See https://example.com first."));
        BuildDetails? build = await client.GetFromJsonAsync<BuildDetails>(await UrlOfAsync(id), Json);

        using (Assert.EnterMultipleScope())
        {
            Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.NotFound));
            Assert.That(build?.Summary, Is.EqualTo("Pick targets off\nfrom the smoke."));
            Assert.That(build?.Patch, Is.EqualTo("0.19.0.2"));
        }
    }

    [Test]
    public async Task Update_LetsAnAdminUseRichMarkdownInARegularUsersBuild()
    {
        int id = await AddBuildAsync(await AddUserAsync("Ravah", Role.User), CurrentPatch);
        using HttpClient client = CreateClient(await AddUserAsync("Admin", Role.Admin));

        using HttpResponseMessage response = await client.PutAsJsonAsync($"/api/builds/{id}", NewBuild(summary: "![Shot](/shot.png)"));

        Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.OK));
    }

    [Test]
    public async Task Create_AcceptsTheItemsOfAnEternalOutOfRotation()
    {
        using HttpClient client = CreateClient(await AddUserAsync("Ravah"));
        Dictionary<string, object?> build = NewBuild();
        build["firstWeaponSlug"] = "eclipse-hammer";
        build["secondWeaponSlug"] = "glint-spear";

        using HttpResponseMessage response = await client.PostAsJsonAsync("/api/builds", build);

        Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.Created));
    }

    [TestCase("name", "")]
    [TestCase("name", "   ")]
    [TestCase("name", null)]
    [TestCase("summary", " \n ")]
    [TestCase("crownSlug", null)]
    [TestCase("consumableSlug", "")]
    public async Task Create_Returns400_ForAMissingField(string field, string? value)
    {
        using HttpClient client = CreateClient(await AddUserAsync("Ravah"));
        Dictionary<string, object?> build = NewBuild();
        build[field] = value;

        using HttpResponseMessage response = await client.PostAsJsonAsync("/api/builds", build);

        Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.BadRequest));
    }

    [TestCase(61, 3000, 3, false)]
    [TestCase(60, 3001, 3, false)]
    [TestCase(60, 3000, 4, false)]
    [TestCase(60, 3000, 3, true)]
    public async Task Create_CapsTheNameAt60_TheSummaryAt3000_AndTheTagsAt3(int nameLength, int summaryLength, int tagCount, bool isCreated)
    {
        using HttpClient client = CreateClient(await AddUserAsync("Ravah"));
        string[] tags = Enum.GetNames<Tag>().Take(tagCount).ToArray();

        using HttpResponseMessage response = await client.PostAsJsonAsync("/api/builds", NewBuild(
            name: new string('n', nameLength),
            summary: new string('s', summaryLength),
            tags: tags));

        Assert.That(response.StatusCode, Is.EqualTo(isCreated ? HttpStatusCode.Created : HttpStatusCode.BadRequest));
    }

    [Test]
    public async Task Create_Returns400_ForAnUnknownTag()
    {
        using HttpClient client = CreateClient(await AddUserAsync("Ravah"));

        using HttpResponseMessage response = await client.PostAsJsonAsync("/api/builds", NewBuild(tags: ["Tank"]));

        Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.BadRequest));
    }

    [Test]
    public async Task Update_ReplacesTheContents_AndLocksTheBuildToTheCurrentPatch()
    {
        User author = await AddUserAsync("Ravah");
        int id = await AddBuildAsync(author, "0.19.0.2", tags: [Tag.Nuker, Tag.Mobile]);
        using HttpClient client = CreateClient(author);
        Dictionary<string, object?> contents = NewBuild(name: " Smoke and Mirrors ", summary: "Stay hidden.", tags: ["Mobile", "Sustain"]);
        contents["secondWeaponSlug"] = "throwing-knives";

        using HttpResponseMessage response = await client.PutAsJsonAsync($"/api/builds/{id}", contents);
        BuildDetails? updated = await response.Content.ReadFromJsonAsync<BuildDetails>(Json);

        using (Assert.EnterMultipleScope())
        {
            Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.OK));
            Assert.That(updated?.Name, Is.EqualTo("Smoke and Mirrors"));
            Assert.That(updated?.Summary, Is.EqualTo("Stay hidden."));
            Assert.That(updated?.Tags, Is.EqualTo(new[] { Tag.Sustain, Tag.Mobile }));
            Assert.That(updated?.Loadout.SecondWeapon.Slug, Is.EqualTo("throwing-knives"));
            Assert.That(updated?.Patch, Is.EqualTo(CurrentPatch));
            Assert.That(updated?.Changes, Is.Empty);
            Assert.That(updated?.Author, Is.EqualTo("Ravah"));
            Assert.That(updated?.PublishedAt, Is.EqualTo(Morning));
            Assert.That(updated?.UpdatedAt, Is.EqualTo(_factory.Clock.GetUtcNow()).Within(TimeSpan.FromMinutes(1)));
        }
    }

    [Test]
    public async Task Update_DropsTheBuildFromTheCache()
    {
        User author = await AddUserAsync("Ravah");
        int id = await AddBuildAsync(author, CurrentPatch, name: "Before");
        using HttpClient signedOut = CreateClient();
        await GetNameAsync(signedOut, id);
        using HttpClient client = CreateClient(author);

        using HttpResponseMessage response = await client.PutAsJsonAsync($"/api/builds/{id}", NewBuild(name: "After"));

        using (Assert.EnterMultipleScope())
        {
            Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.OK));
            Assert.That(await GetNameAsync(signedOut, id), Is.EqualTo("After"));
        }
    }

    [Test]
    public async Task Update_Returns404_ForSomeoneElsesBuild_AndChangesNothing()
    {
        int id = await AddBuildAsync(await AddUserAsync("Ravah"), "0.19.0.2");
        using HttpClient client = CreateClient(await AddUserAsync("Vaton", Role.Creator));

        using HttpResponseMessage response = await client.PutAsJsonAsync($"/api/builds/{id}", NewBuild(name: "Mine now"));
        BuildDetails? build = await client.GetFromJsonAsync<BuildDetails>(await UrlOfAsync(id), Json);

        using (Assert.EnterMultipleScope())
        {
            Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.NotFound));
            Assert.That(build?.Name, Is.EqualTo("Shadow Hunter"));
            Assert.That(build?.Patch, Is.EqualTo("0.19.0.2"));
        }
    }

    [Test]
    public async Task Update_LetsAnAdminEditAnyBuild()
    {
        int id = await AddBuildAsync(await AddUserAsync("Ravah"), "0.19.0.2");
        using HttpClient client = CreateClient(await AddUserAsync("Admin", Role.Admin));

        using HttpResponseMessage response = await client.PutAsJsonAsync($"/api/builds/{id}", NewBuild(name: "Tidied up"));
        BuildDetails? build = await response.Content.ReadFromJsonAsync<BuildDetails>(Json);

        using (Assert.EnterMultipleScope())
        {
            Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.OK));
            Assert.That(build?.Name, Is.EqualTo("Tidied up"));
            Assert.That(build?.Author, Is.EqualTo("Ravah"));
        }
    }

    [Test]
    public async Task Update_Returns404_ForAnUnknownBuild()
    {
        using HttpClient client = CreateClient(await AddUserAsync("Ravah"));

        using HttpResponseMessage response = await client.PutAsJsonAsync("/api/builds/999999", NewBuild());

        Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.NotFound));
    }

    [Test]
    public async Task Update_ValidatesLikeCreate()
    {
        User author = await AddUserAsync("Ravah");
        int id = await AddBuildAsync(author, CurrentPatch);
        using HttpClient client = CreateClient(author);
        Dictionary<string, object?> contents = NewBuild();
        contents["amuletSlug"] = "coelacanth";

        using HttpResponseMessage response = await client.PutAsJsonAsync($"/api/builds/{id}", contents);

        using (Assert.EnterMultipleScope())
        {
            Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.BadRequest));
            Assert.That(await DetailOfAsync(response), Is.EqualTo("Coelacanth isn't in the game."));
        }
    }

    [TestCase("Shadow Hunter's Kit!", "shadow-hunters-kit")]
    [TestCase("Ракета", "build")]
    [TestCase("New", "new-2")]
    [TestCase("Authors", "authors-2")]
    public async Task Create_MakesTheSlugFromTheName(string name, string expected)
    {
        using HttpClient client = CreateClient(await AddUserAsync("Ravah"));

        using HttpResponseMessage response = await client.PostAsJsonAsync("/api/builds", NewBuild(name: name));
        BuildDetails? created = await response.Content.ReadFromJsonAsync<BuildDetails>(Json);

        using (Assert.EnterMultipleScope())
        {
            Assert.That(created?.Slug, Is.EqualTo(expected));
            Assert.That(response.Headers.Location?.ToString(), Is.EqualTo($"/api/builds/{expected}"));
        }
    }

    [Test]
    public async Task Create_AppendsANumberToATakenSlug()
    {
        using HttpClient client = CreateClient(await AddUserAsync("Ravah"));

        using HttpResponseMessage first = await client.PostAsJsonAsync("/api/builds", NewBuild(name: "Tank"));
        using HttpResponseMessage second = await client.PostAsJsonAsync("/api/builds", NewBuild(name: "Tank"));

        using (Assert.EnterMultipleScope())
        {
            Assert.That((await first.Content.ReadFromJsonAsync<BuildDetails>(Json))?.Slug, Is.EqualTo("tank"));
            Assert.That((await second.Content.ReadFromJsonAsync<BuildDetails>(Json))?.Slug, Is.EqualTo("tank-2"));
        }
    }

    [Test]
    public async Task Get_FindsABuildBySlug_IgnoringCase_ButNotByItsId()
    {
        int id = await AddBuildAsync(await AddUserAsync("Ravah"), CurrentPatch);
        string url = await UrlOfAsync(id);
        using HttpClient client = CreateClient();

        BuildDetails? build = await client.GetFromJsonAsync<BuildDetails>(url.ToUpperInvariant().Replace("/API/BUILDS/", "/api/builds/"), Json);
        using HttpResponseMessage byId = await client.GetAsync($"/api/builds/{id}");

        using (Assert.EnterMultipleScope())
        {
            Assert.That(build?.Id, Is.EqualTo(id));
            Assert.That(byId.StatusCode, Is.EqualTo(HttpStatusCode.NotFound));
        }
    }

    [Test]
    public async Task Update_KeepsTheSlug_WhenTheNameChanges()
    {
        User author = await AddUserAsync("Ravah");
        int id = await AddBuildAsync(author, CurrentPatch, name: "Before");
        string url = await UrlOfAsync(id);
        using HttpClient client = CreateClient(author);

        using HttpResponseMessage response = await client.PutAsJsonAsync($"/api/builds/{id}", NewBuild(name: "After"));
        BuildDetails? read = await client.GetFromJsonAsync<BuildDetails>(url, Json);

        Assert.That(read?.Name, Is.EqualTo("After"));
    }

    [Test]
    public async Task Delete_RemovesTheBuild()
    {
        User author = await AddUserAsync("Ravah");
        int id = await AddBuildAsync(author, CurrentPatch, tags: [Tag.Nuker]);
        string url = await UrlOfAsync(id);
        using HttpClient client = CreateClient(author);

        using HttpResponseMessage response = await client.DeleteAsync($"/api/builds/{id}");
        using HttpResponseMessage read = await client.GetAsync(url);

        using (Assert.EnterMultipleScope())
        {
            Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.NoContent));
            Assert.That(read.StatusCode, Is.EqualTo(HttpStatusCode.NotFound));
        }
    }

    [Test]
    public async Task Delete_DropsTheBuildFromTheCache()
    {
        User author = await AddUserAsync("Ravah");
        int id = await AddBuildAsync(author, CurrentPatch);
        using HttpClient signedOut = CreateClient();
        await GetNameAsync(signedOut, id);
        string url = await UrlOfAsync(id);
        using HttpClient client = CreateClient(author);

        using HttpResponseMessage response = await client.DeleteAsync($"/api/builds/{id}");
        using HttpResponseMessage read = await signedOut.GetAsync(url);

        using (Assert.EnterMultipleScope())
        {
            Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.NoContent));
            Assert.That(read.StatusCode, Is.EqualTo(HttpStatusCode.NotFound));
        }
    }

    [TestCase(Role.Creator, HttpStatusCode.NotFound)]
    [TestCase(Role.Admin, HttpStatusCode.NoContent)]
    public async Task Delete_LetsOnlyAnAdminDeleteSomeoneElsesBuild(Role role, HttpStatusCode expected)
    {
        int id = await AddBuildAsync(await AddUserAsync("Ravah"), CurrentPatch);
        using HttpClient client = CreateClient(await AddUserAsync("Vaton", role));

        using HttpResponseMessage response = await client.DeleteAsync($"/api/builds/{id}");

        Assert.That(response.StatusCode, Is.EqualTo(expected));
    }

    [Test]
    public async Task Delete_Returns404_ForAnUnknownBuild()
    {
        using HttpClient client = CreateClient(await AddUserAsync("Ravah"));

        using HttpResponseMessage response = await client.DeleteAsync("/api/builds/999999");

        Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.NotFound));
    }

    // Ravah's items, Last Wish and a Health Potion, all in the game as of the latest patch.
    private static Dictionary<string, object?> NewBuild(string name = "Shadow Hunter", string summary = "Pick targets off from the smoke.", string[]? tags = null)
    {
        return new()
        {
            ["name"] = name,
            ["summary"] = summary,
            ["crownSlug"] = "shadowsmoke-crown",
            ["amuletSlug"] = "stalking-amulet",
            ["firstWeaponSlug"] = "talonflight-crossbow",
            ["secondWeaponSlug"] = "ringblade",
            ["anchorSlug"] = "last-wish",
            ["consumableSlug"] = "health-potion",
            ["tags"] = tags ?? ["Nuker"],
        };
    }

    private static async Task<List<string>> GetTrendingNamesAsync(HttpClient client)
    {
        PagedResults<BuildSummary>? results = await client.GetFromJsonAsync<PagedResults<BuildSummary>>("/api/builds?sort=trending", Json);
        return results!.Items.Select(build => build.Name).ToList();
    }

    private async Task<string> GetNameAsync(HttpClient client, int id)
    {
        BuildDetails? build = await client.GetFromJsonAsync<BuildDetails>(await UrlOfAsync(id), Json);
        return build!.Name;
    }

    // Saved straight to the database, so the cache doesn't know.
    private async Task SetNameAsync(int id, string name)
    {
        using IServiceScope scope = _factory.Services.CreateScope();
        TowerDbContext db = scope.ServiceProvider.GetRequiredService<TowerDbContext>();
        await db.Builds.Where(build => build.Id == id).ExecuteUpdateAsync(setters => setters.SetProperty(build => build.Name, name));
    }

    private static async Task<string?> DetailOfAsync(HttpResponseMessage response)
    {
        JsonElement problem = await response.Content.ReadFromJsonAsync<JsonElement>();
        return problem.GetProperty("detail").GetString();
    }

    private async Task<User> AddUserAsync(string? username, Role role = Role.User, bool isBanned = false)
    {
        using IServiceScope scope = _factory.Services.CreateScope();
        TowerDbContext db = scope.ServiceProvider.GetRequiredService<TowerDbContext>();
        User user = new User
        {
            DiscordId = 76561198000000000 + await db.Users.CountAsync() + 1,
            Username = username,
            UserRole = role,
            IsBanned = isBanned,
        };
        db.Users.Add(user);
        await db.SaveChangesAsync();
        return user;
    }

    // Saved straight to the database, so the build can be locked to any patch.
    private async Task<int> AddBuildAsync(
        User author,
        string patch,
        string amulet = "stalking-amulet",
        string firstWeapon = "talonflight-crossbow",
        string secondWeapon = "ringblade",
        Tag[]? tags = null,
        string name = "Shadow Hunter",
        DateTimeOffset? publishedAt = null)
    {
        using IServiceScope scope = _factory.Services.CreateScope();
        TowerDbContext db = scope.ServiceProvider.GetRequiredService<TowerDbContext>();
        Dictionary<string, int> items = await db.Items.ToDictionaryAsync(item => item.Slug, item => item.Id);
        Build build = new Build
        {
            Slug = Guid.NewGuid().ToString(),
            AuthorId = author.Id,
            PatchId = await db.Patches.Where(candidate => candidate.Version == patch).Select(candidate => candidate.Id).SingleAsync(),
            Name = name,
            Summary = "Pick targets off\nfrom the smoke.",
            CrownId = items["shadowsmoke-crown"],
            AmuletId = items[amulet],
            FirstWeaponId = items[firstWeapon],
            SecondWeaponId = items[secondWeapon],
            AnchorId = items["last-wish"],
            ConsumableId = items["health-potion"],
            PublishedAt = publishedAt ?? Morning,
            Tags = (tags ?? []).Select(tag => new BuildTag { Tag = tag }).ToList(),
        };
        db.Builds.Add(build);
        await db.SaveChangesAsync();
        return build.Id;
    }

    private async Task<string> UrlOfAsync(int id)
    {
        using IServiceScope scope = _factory.Services.CreateScope();
        TowerDbContext db = scope.ServiceProvider.GetRequiredService<TowerDbContext>();
        return $"/api/builds/{await db.Builds.Where(build => build.Id == id).Select(build => build.Slug).SingleAsync()}";
    }

    // Each from a user of its own, as a user rates a build only once.
    private async Task AddRatingsAsync(int buildId, DateTimeOffset ratedAt, params short[] values)
    {
        using IServiceScope scope = _factory.Services.CreateScope();
        TowerDbContext db = scope.ServiceProvider.GetRequiredService<TowerDbContext>();
        foreach (short value in values)
        {
            User rater = await AddUserAsync(null);
            db.BuildRatings.Add(new BuildRating { BuildId = buildId, UserId = rater.Id, Value = value, RatedAt = ratedAt });
        }

        await db.SaveChangesAsync();
    }

    private async Task AddCommentsAsync(int buildId, User author, params DateTimeOffset[] publishedAt)
    {
        using IServiceScope scope = _factory.Services.CreateScope();
        TowerDbContext db = scope.ServiceProvider.GetRequiredService<TowerDbContext>();
        db.BuildComments.AddRange(publishedAt.Select(date => new BuildComment { BuildId = buildId, AuthorId = author.Id, Body = "Nice.", PublishedAt = date }));
        await db.SaveChangesAsync();
    }

    // Signed in as the user, with the cookie the app would set for them, or signed out.
    private HttpClient CreateClient(User? user = null)
    {
        HttpClient client = _factory.CreateClient(new WebApplicationFactoryClientOptions { AllowAutoRedirect = false, HandleCookies = false });
        if (user is not null)
        {
            CookieAuthenticationOptions options = _factory.Services.GetRequiredService<IOptionsMonitor<CookieAuthenticationOptions>>()
                .Get(CookieAuthenticationDefaults.AuthenticationScheme);
            ClaimsPrincipal principal = new UserSession(user.Id).ToPrincipal(CookieAuthenticationDefaults.AuthenticationScheme);
            AuthenticationTicket ticket = new AuthenticationTicket(principal, CookieAuthenticationDefaults.AuthenticationScheme);
            client.DefaultRequestHeaders.Add("Cookie", $"{options.Cookie.Name}={options.TicketDataFormat.Protect(ticket)}");
        }

        return client;
    }
}
