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
using Tower.Server.Utilities.Extensions;

namespace Tower.Server.Tests;

public class GuidesTests
{
    private static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web)
    {
        Converters = { new JsonStringEnumConverter(allowIntegerValues: false) },
    };

    private static readonly DateTimeOffset Morning = new(2026, 10, 1, 9, 0, 0, TimeSpan.Zero);
    /// <summary>How long the first page of a ranked list is held; it expires on a boundary of this.</summary>
    private static readonly TimeSpan PageSlot = TimeSpan.FromMinutes(30);

    private TowerApiFactory _factory = null!;

    // Search and the sitemap read the game, so it's seeded once and only guides and users are cleared between tests.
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
    public async Task DeleteGuidesAndUsersAsync()
    {
        using IServiceScope scope = _factory.Services.CreateScope();
        TowerDbContext db = scope.ServiceProvider.GetRequiredService<TowerDbContext>();
        await db.Guides.ExecuteDeleteAsync();
        // TowerHub's own accounts come from the migrations, so they stay.
        await db.Users.Where(user => user.DiscordId > 2).ExecuteDeleteAsync();
        _factory.Services.GetRequiredService<ContentCache>().Invalidate();
    }

    [Test]
    public async Task GetList_ReturnsSummaries_NewestFirst_WithoutBodies()
    {
        User author = await AddUserAsync("Ravah");
        await AddGuideAsync(author, "Oldest", Morning);
        await AddGuideAsync(author, "Newest", Morning.AddDays(2));
        await AddGuideAsync(author, "Middle", Morning.AddDays(1));
        using HttpClient client = CreateClient();

        using JsonDocument document = JsonDocument.Parse(await client.GetStringAsync("/api/guides"));
        List<JsonElement> guides = document.RootElement.GetProperty("items").EnumerateArray().ToList();

        using (Assert.EnterMultipleScope())
        {
            Assert.That(guides.Select(guide => guide.GetProperty("title").GetString()), Is.EqualTo(new[] { "Newest", "Middle", "Oldest" }));
            Assert.That(guides.Select(guide => guide.TryGetProperty("body", out _)), Is.All.False);
        }
    }

    [Test]
    public async Task Search_FindsGuides_ByTitle()
    {
        User author = await AddUserAsync("Vaton");
        await AddGuideAsync(author, "Ravah tips", Morning);
        await AddGuideAsync(author, "Ranked basics", Morning.AddDays(2));
        using HttpClient client = CreateClient();

        List<SearchResult>? results = await client.GetFromJsonAsync<List<SearchResult>>("/api/system/search?q=ravah", Json);

        Assert.That(
            results!.Where(result => result.Kind == SearchResultKind.Guide),
            Is.EqualTo(new[] { new SearchResult(SearchResultKind.Guide, "Ravah tips", "ravah-tips") }));
    }

    [Test]
    public async Task Search_TreatsLikesWildcardsAsText()
    {
        User author = await AddUserAsync("Vaton");
        await AddGuideAsync(author, "100% Ravah", Morning);
        await AddGuideAsync(author, "1000 ways to win", Morning);
        using HttpClient client = CreateClient();

        List<SearchResult>? results = await client.GetFromJsonAsync<List<SearchResult>>("/api/system/search?q=00%25", Json);

        Assert.That(results!.Select(result => result.Name), Is.EqualTo(new[] { "100% Ravah" }));
    }

    [TestCase("", 10)]
    [TestCase("?pageSize=2", 2)]
    [TestCase("?pageSize=0", 10)]
    [TestCase("?pageSize=100", 50)]
    [TestCase("?page=6", 1)]
    [TestCase("?page=7", 0)]
    public async Task GetList_PagesTenByDefault_AndAtMostFifty(string query, int expected)
    {
        User author = await AddUserAsync("Ravah");
        await AddGuidesAsync(author, 51);
        using HttpClient client = CreateClient();

        PagedResults<GuideSummary>? page = await client.GetFromJsonAsync<PagedResults<GuideSummary>>($"/api/guides{query}", Json);

        using (Assert.EnterMultipleScope())
        {
            Assert.That(page!.Items, Has.Count.EqualTo(expected));
            Assert.That(page.Total, Is.EqualTo(51));
        }
    }

    [Test]
    public async Task GetList_GivesEachGuideItsByline_Category_AndReadingTime()
    {
        User author = await AddUserAsync("Ravah");
        await AddGuideAsync(author, "Ravah 101", Morning.AddDays(1), category: GuideCategory.Eternal, body: Words(500));
        await AddGuideAsync(author, "Ranked basics", Morning, body: "Play safe.");
        using HttpClient client = CreateClient();

        List<GuideSummary> guides = (await client.GetFromJsonAsync<PagedResults<GuideSummary>>("/api/guides", Json))!.Items;

        using (Assert.EnterMultipleScope())
        {
            Assert.That(guides[0].Author, Is.EqualTo("Ravah"));
            Assert.That(guides[0].Category, Is.EqualTo(GuideCategory.Eternal));
            // 500 words at 200 a minute is 2.5, which rounds up.
            Assert.That(guides[0].ReadingMinutes, Is.EqualTo(3));
            Assert.That(guides[1].Category, Is.EqualTo(GuideCategory.Community));
            Assert.That(guides[1].ReadingMinutes, Is.EqualTo(1));
        }
    }

    [Test]
    public async Task GetList_KeepsTheAuthorsGuides_IgnoringCase()
    {
        await AddGuideAsync(await AddUserAsync("Ravah"), "Ravah 101", Morning);
        await AddGuideAsync(await AddUserAsync("Vaton"), "Vaton 101", Morning.AddDays(1));
        using HttpClient client = CreateClient();

        PagedResults<GuideSummary>? page = await client.GetFromJsonAsync<PagedResults<GuideSummary>>("/api/guides?author=%20RAVAH%20", Json);

        using (Assert.EnterMultipleScope())
        {
            Assert.That(page!.Items.Select(guide => guide.Title), Is.EqualTo(new[] { "Ravah 101" }));
            Assert.That(page.Total, Is.EqualTo(1));
        }
    }

    [Test]
    public async Task GetList_KeepsGuides_ByTitleOnly_IgnoringCase_AndTreatingWildcardsAsText()
    {
        User author = await AddUserAsync("Vaton");
        await AddGuideAsync(author, "Opening moves", Morning.AddDays(3));
        await AddGuideAsync(author, "RAVAH tips", Morning.AddDays(2));
        await AddGuideAsync(author, "100% wins", Morning.AddDays(1));
        await AddGuideAsync(author, "1000 ways", Morning);
        using HttpClient client = CreateClient();

        using (Assert.EnterMultipleScope())
        {
            // A guide's summary ("Opening moves, in short.") isn't searched.
            Assert.That(await TitlesOfAsync(client, "?search=ravah"), Is.EqualTo(new[] { "RAVAH tips" }));
            Assert.That(await TitlesOfAsync(client, "?search=short"), Is.Empty);
            Assert.That(await TitlesOfAsync(client, "?search=%20TIPS%20"), Is.EqualTo(new[] { "RAVAH tips" }));
            Assert.That(await TitlesOfAsync(client, "?search=00%25"), Is.EqualTo(new[] { "100% wins" }));
            Assert.That(await TitlesOfAsync(client, "?search=avah"), Is.EqualTo(new[] { "RAVAH tips" }));
        }
    }

    [Test]
    public async Task GetList_KeepsGuides_ByCategory_IgnoringCase()
    {
        User author = await AddUserAsync("Vaton");
        await AddGuideAsync(author, "Ravah 101", Morning.AddDays(3), category: GuideCategory.Eternal);
        await AddGuideAsync(author, "Vaton 101", Morning.AddDays(2));
        await AddGuideAsync(author, "Ranked basics", Morning.AddDays(1), category: GuideCategory.General);
        await AddGuideAsync(author, "Fun stuff", Morning);
        using HttpClient client = CreateClient();

        using (Assert.EnterMultipleScope())
        {
            Assert.That(await TitlesOfAsync(client, "?category=general"), Is.EqualTo(new[] { "Ranked basics" }));
            Assert.That(await TitlesOfAsync(client, "?category=Eternal"), Is.EqualTo(new[] { "Ravah 101" }));
            Assert.That(await TitlesOfAsync(client, "?category=community"), Is.EqualTo(new[] { "Vaton 101", "Fun stuff" }));
        }
    }

    [Test]
    public async Task GetList_Returns400_ForAnUnknownCategory()
    {
        using HttpClient client = CreateClient();

        using HttpResponseMessage response = await client.GetAsync("/api/guides?category=ravah");

        Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.BadRequest));
    }

    [Test]
    public async Task GetList_CombinesFilters_AndCountsTheTotalAcrossPages()
    {
        User ravah = await AddUserAsync("Ravah");
        User vaton = await AddUserAsync("Vaton");
        await AddGuideAsync(ravah, "Combo one", Morning.AddDays(2));
        await AddGuideAsync(ravah, "Combo two", Morning.AddDays(1));
        await AddGuideAsync(vaton, "Combo three", Morning);
        await AddGuideAsync(ravah, "Combo general", Morning, category: GuideCategory.General);
        using HttpClient client = CreateClient();

        PagedResults<GuideSummary>? page = await client.GetFromJsonAsync<PagedResults<GuideSummary>>("/api/guides?search=combo&category=community&author=ravah&pageSize=1", Json);

        using (Assert.EnterMultipleScope())
        {
            Assert.That(page!.Items.Select(guide => guide.Title), Is.EqualTo(new[] { "Combo one" }));
            Assert.That(page.Total, Is.EqualTo(2));
        }
    }

    [Test]
    public async Task GetAuthors_ListsThoseWhoHavePublished_OnceEach_Alphabetically_NarrowedBySearch()
    {
        User vaton = await AddUserAsync("Vaton");
        User ravah = await AddUserAsync("Ravah");
        await AddUserAsync("Quiet");
        await AddGuideAsync(vaton, "One", Morning);
        await AddGuideAsync(vaton, "Two", Morning);
        await AddGuideAsync(ravah, "Three", Morning);
        using HttpClient client = CreateClient();

        List<string>? everyone = await client.GetFromJsonAsync<List<string>>("/api/guides/authors", Json);
        List<string>? narrowed = await client.GetFromJsonAsync<List<string>>("/api/guides/authors?search=VAT", Json);

        List<string>? middle = await client.GetFromJsonAsync<List<string>>("/api/guides/authors?search=ato", Json);

        using (Assert.EnterMultipleScope())
        {
            Assert.That(everyone, Is.EqualTo(new[] { "Ravah", "Vaton" }));
            Assert.That(narrowed, Is.EqualTo(new[] { "Vaton" }));
            Assert.That(middle, Is.Empty);
        }
    }

    [Test]
    public async Task GetList_SortsByTrending_TheMostRatingsAndCommentsInTheLastWeekFirst_ThenTheNewest()
    {
        User author = await AddUserAsync("Ravah");
        DateTimeOffset now = _factory.Clock.GetUtcNow();
        await AddGuideAsync(author, "Quiet", Morning.AddDays(3));
        int stale = await AddGuideAsync(author, "Busy last month", Morning.AddDays(2));
        int rated = await AddGuideAsync(author, "Rated", Morning.AddDays(1));
        int busy = await AddGuideAsync(author, "Busy", Morning);
        await AddRatingsAsync(stale, now.AddDays(-8), 5, 5, 5);
        await AddCommentsAsync(stale, author, now.AddDays(-30));
        await AddRatingsAsync(rated, now.AddDays(-6), 1);
        await AddRatingsAsync(busy, now.AddDays(-1), 4);
        await AddCommentsAsync(busy, author, now.AddHours(-1));
        using HttpClient client = CreateClient();

        List<GuideSummary> guides = (await client.GetFromJsonAsync<PagedResults<GuideSummary>>("/api/guides?sort=trending", Json))!.Items;

        Assert.That(guides.Select(guide => guide.Title), Is.EqualTo(new[] { "Busy", "Rated", "Quiet", "Busy last month" }));
    }

    [Test]
    public async Task GetList_ServesTheCachedFirstPageOfTrending_For30Minutes()
    {
        User author = await AddUserAsync("Ravah");
        DateTimeOffset now = _factory.Clock.GetUtcNow();
        int quiet = await AddGuideAsync(author, "Quiet", Morning.AddDays(1));
        int busy = await AddGuideAsync(author, "Busy", Morning);
        await AddRatingsAsync(busy, now, 4);
        using HttpClient client = CreateClient();
        _factory.Clock.AlignTo(PageSlot);
        await GetTrendingTitlesAsync(client);

        await AddRatingsAsync(quiet, now, 5, 5);
        List<string> whileCached = await GetTrendingTitlesAsync(client);
        _factory.Clock.Advance(TimeSpan.FromMinutes(30) - TimeSpan.FromSeconds(1));
        List<string> justBeforeExpiry = await GetTrendingTitlesAsync(client);
        _factory.Clock.Advance(TimeSpan.FromSeconds(1));
        List<string> afterExpiry = await GetTrendingTitlesAsync(client);

        using (Assert.EnterMultipleScope())
        {
            Assert.That(whileCached, Is.EqualTo(new[] { "Busy", "Quiet" }));
            Assert.That(justBeforeExpiry, Is.EqualTo(new[] { "Busy", "Quiet" }));
            Assert.That(afterExpiry, Is.EqualTo(new[] { "Quiet", "Busy" }));
        }
    }

    // Replicas fill a page at different times in its slot, so it ranks as of the slot's start rather than of the fill.
    [Test]
    public async Task GetList_RanksTheCachedPageOfTrending_AsOfTheStartOfItsSlot()
    {
        User author = await AddUserAsync("Ravah");
        _factory.Clock.AlignTo(PageSlot);
        DateTimeOffset slotStart = _factory.Clock.SlotStart(PageSlot);
        _factory.Clock.Advance(TimeSpan.FromMinutes(10));
        await AddGuideAsync(author, "Newer", Morning.AddDays(1));
        int older = await AddGuideAsync(author, "Older", Morning);
        // In the week before the slot began, but not the week before the fill ten minutes later.
        await AddRatingsAsync(older, slotStart - Ranking.TrendingWindow + TimeSpan.FromMinutes(5), 4);
        using HttpClient client = CreateClient();

        List<string> titles = await GetTrendingTitlesAsync(client);

        Assert.That(titles, Is.EqualTo(new[] { "Older", "Newer" }));
    }

    [Test]
    public async Task GetList_DoesNotCacheLatest_ASearchOrALaterPage()
    {
        User author = await AddUserAsync("Ravah");
        await AddGuideAsync(author, "First", Morning);
        using HttpClient client = CreateClient();
        await client.GetFromJsonAsync<PagedResults<GuideSummary>>("/api/guides", Json);
        await client.GetFromJsonAsync<PagedResults<GuideSummary>>("/api/guides?sort=trending&search=guide", Json);
        await client.GetFromJsonAsync<PagedResults<GuideSummary>>("/api/guides?sort=trending&page=2&pageSize=1", Json);

        await AddGuideAsync(author, "Second guide", Morning.AddDays(1));

        using (Assert.EnterMultipleScope())
        {
            Assert.That((await client.GetFromJsonAsync<PagedResults<GuideSummary>>("/api/guides", Json))!.Items, Has.Count.EqualTo(2));
            Assert.That((await client.GetFromJsonAsync<PagedResults<GuideSummary>>("/api/guides?sort=trending&search=guide", Json))!.Items, Has.Count.EqualTo(1));
            Assert.That((await client.GetFromJsonAsync<PagedResults<GuideSummary>>("/api/guides?sort=trending&page=2&pageSize=1", Json))!.Items, Has.Count.EqualTo(1));
        }
    }

    // Fewer than five ratings go after the rest, so one 5 can't lead. The same average goes to the most ratings.
    [Test]
    public async Task GetList_SortsByTop_TheHighestAverageOfFiveRatingsOrMoreFirst()
    {
        User author = await AddUserAsync("Ravah");
        DateTimeOffset now = _factory.Clock.GetUtcNow();
        await AddGuideAsync(author, "Unrated", Morning.AddDays(4));
        int once = await AddGuideAsync(author, "Loved once", Morning.AddDays(3));
        int good = await AddGuideAsync(author, "Good", Morning.AddDays(2));
        int popular = await AddGuideAsync(author, "Good and popular", Morning.AddDays(1));
        int great = await AddGuideAsync(author, "Great", Morning);
        await AddRatingsAsync(once, now, 5);
        await AddRatingsAsync(good, now, 4, 4, 5);
        await AddRatingsAsync(popular, now, 4, 4, 5, 4, 4, 5);
        await AddRatingsAsync(great, now, 5, 5, 5, 4, 4);
        using HttpClient client = CreateClient();

        List<GuideSummary> guides = (await client.GetFromJsonAsync<PagedResults<GuideSummary>>("/api/guides?sort=top", Json))!.Items;

        Assert.That(guides.Select(guide => guide.Title), Is.EqualTo(new[] { "Great", "Good and popular", "Loved once", "Good", "Unrated" }));
    }

    [Test]
    public async Task Get_FindsAGuideBySlug_IgnoringCase_ButNotByItsId()
    {
        int id = await AddGuideAsync(await AddUserAsync("Ravah"), "Ravah 101", Morning);
        using HttpClient client = CreateClient();

        GuideDetails? guide = await client.GetFromJsonAsync<GuideDetails>("/api/guides/RAVAH-101", Json);
        using HttpResponseMessage byId = await client.GetAsync($"/api/guides/{id}");

        using (Assert.EnterMultipleScope())
        {
            Assert.That(guide?.Id, Is.EqualTo(id));
            Assert.That(guide?.Slug, Is.EqualTo("ravah-101"));
            Assert.That(byId.StatusCode, Is.EqualTo(HttpStatusCode.NotFound));
        }
    }

    [Test]
    public async Task Get_Returns404_ForAnUnknownGuide()
    {
        using HttpClient client = CreateClient();

        using HttpResponseMessage response = await client.GetAsync("/api/guides/no-such-guide");

        Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.NotFound));
    }

    [Test]
    public async Task Get_ReturnsTheWholeGuide_ThatNoOneSignedOutCanEdit()
    {
        User author = await AddUserAsync("Ravah");
        await AddGuideAsync(author, "Ravah 101", Morning, body: "## Opening\nUse **The Parliament**.");
        using HttpClient client = CreateClient();

        GuideDetails? guide = await client.GetFromJsonAsync<GuideDetails>("/api/guides/ravah-101", Json);

        using (Assert.EnterMultipleScope())
        {
            Assert.That(guide?.Title, Is.EqualTo("Ravah 101"));
            Assert.That(guide?.Summary, Is.EqualTo("Ravah 101, in short."));
            Assert.That(guide?.Body, Is.EqualTo("## Opening\nUse **The Parliament**."));
            Assert.That(guide?.Author, Is.EqualTo("Ravah"));
            Assert.That(guide?.PublishedAt, Is.EqualTo(Morning));
            Assert.That(guide?.UpdatedAt, Is.Null);
            Assert.That(guide?.Category, Is.EqualTo(GuideCategory.Community));
            Assert.That(guide?.IsPublished, Is.True);
            Assert.That(guide?.CanEdit, Is.False);
            Assert.That(guide?.CanDelete, Is.False);
        }
    }

    [TestCase(Role.User, false, true)]
    [TestCase(Role.Creator, false, true)]
    [TestCase(Role.Admin, false, true)]
    // Banned after writing it.
    [TestCase(Role.User, true, false)]
    public async Task Get_SaysWhetherTheAuthorCanEdit(Role role, bool isBanned, bool canEdit)
    {
        User author = await AddUserAsync("Ravah", role, isBanned);
        await AddGuideAsync(author, "Ravah 101", Morning);
        using HttpClient client = CreateClient(author);

        GuideDetails? guide = await client.GetFromJsonAsync<GuideDetails>("/api/guides/ravah-101", Json);

        Assert.That(guide?.CanEdit, Is.EqualTo(canEdit));
    }

    [TestCase(Role.Creator, false)]
    [TestCase(Role.Admin, true)]
    public async Task Get_LetsOnlyAnAdminEditSomeoneElsesGuide(Role role, bool canEdit)
    {
        User author = await AddUserAsync("Ravah");
        await AddGuideAsync(author, "Ravah 101", Morning);
        using HttpClient client = CreateClient(await AddUserAsync("Vaton", role));

        GuideDetails? guide = await client.GetFromJsonAsync<GuideDetails>("/api/guides/ravah-101", Json);

        Assert.That(guide?.CanEdit, Is.EqualTo(canEdit));
    }

    [TestCase(GuideCategory.Community, Role.User, true)]
    [TestCase(GuideCategory.General, Role.User, false)]
    [TestCase(GuideCategory.Eternal, Role.Creator, false)]
    [TestCase(GuideCategory.General, Role.Admin, true)]
    [TestCase(GuideCategory.Eternal, Role.Admin, true)]
    public async Task Get_LetsTheAuthorDeleteACommunityGuide_ButOnlyAnAdminAGeneralOrEternalOne(GuideCategory category, Role role, bool canDelete)
    {
        User author = await AddUserAsync("Ravah", role);
        await AddGuideAsync(author, "Ravah 101", Morning, category: category);
        using HttpClient client = CreateClient(author);

        GuideDetails? guide = await client.GetFromJsonAsync<GuideDetails>("/api/guides/ravah-101", Json);

        using (Assert.EnterMultipleScope())
        {
            Assert.That(guide?.CanEdit, Is.True);
            Assert.That(guide?.CanDelete, Is.EqualTo(canDelete));
        }
    }

    [Test]
    public async Task Create_PublishesTheGuideNow_UnderTheAuthorsUsername_Trimmed()
    {
        User author = await AddUserAsync("Ravah");
        using HttpClient client = CreateClient(author);

        using HttpResponseMessage response = await client.PostAsJsonAsync("/api/guides", new
        {
            title = "  Ravah 101  ",
            summary = " Getting started. ",
            body = "\n## Opening\nUse **The Parliament**.\n\n",
            category = "Community",
            template = "community-general",
        });
        GuideDetails? created = await response.Content.ReadFromJsonAsync<GuideDetails>(Json);
        GuideDetails? read = await client.GetFromJsonAsync<GuideDetails>(response.Headers.Location!.ToString(), Json);

        using (Assert.EnterMultipleScope())
        {
            Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.Created));
            Assert.That(created?.Title, Is.EqualTo("Ravah 101"));
            Assert.That(created?.Summary, Is.EqualTo("Getting started."));
            Assert.That(created?.Body, Is.EqualTo("## Opening\nUse **The Parliament**."));
            Assert.That(created?.Author, Is.EqualTo("Ravah"));
            Assert.That(created?.Category, Is.EqualTo(GuideCategory.Community));
            Assert.That(created?.IsPublished, Is.True);
            Assert.That(created?.PublishedAt, Is.EqualTo(_factory.Clock.GetUtcNow()).Within(TimeSpan.FromMinutes(1)));
            Assert.That(created?.UpdatedAt, Is.Null);
            Assert.That(created?.CanEdit, Is.True);
            Assert.That(read, Is.EqualTo(created));
        }
    }

    [TestCase("Ravah's 101: The Basics!", "ravahs-101-the-basics")]
    [TestCase("Ракета", "guide")]
    [TestCase("New", "new-2")]
    [TestCase("Drafts", "drafts-2")]
    [TestCase("Authors", "authors-2")]
    public async Task Create_MakesTheSlugFromTheTitle(string title, string expected)
    {
        using HttpClient client = CreateClient(await AddUserAsync("Ravah"));

        using HttpResponseMessage response = await client.PostAsJsonAsync("/api/guides", new { title, summary = "Summary", body = "Body", category = "Community", template = "community-general" });
        GuideDetails? created = await response.Content.ReadFromJsonAsync<GuideDetails>(Json);

        using (Assert.EnterMultipleScope())
        {
            Assert.That(created?.Slug, Is.EqualTo(expected));
            Assert.That(response.Headers.Location?.ToString(), Is.EqualTo($"/api/guides/{expected}"));
        }
    }

    [Test]
    public async Task Create_AppendsANumberToATakenSlug_EvenADrafts()
    {
        User author = await AddUserAsync("Ravah");
        await AddGuideAsync(author, "Ranked basics", Morning, isPublished: false);
        using HttpClient client = CreateClient(author);

        using HttpResponseMessage second = await client.PostAsJsonAsync("/api/guides", NewGuide());
        using HttpResponseMessage third = await client.PostAsJsonAsync("/api/guides", NewGuide());

        using (Assert.EnterMultipleScope())
        {
            Assert.That((await second.Content.ReadFromJsonAsync<GuideDetails>(Json))?.Slug, Is.EqualTo("ranked-basics-2"));
            Assert.That((await third.Content.ReadFromJsonAsync<GuideDetails>(Json))?.Slug, Is.EqualTo("ranked-basics-3"));
        }
    }

    [Test]
    public async Task Create_Returns401_WhenNoOneIsSignedIn()
    {
        using HttpClient client = CreateClient();

        using HttpResponseMessage response = await client.PostAsJsonAsync("/api/guides", NewGuide());

        Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.Unauthorized));
    }

    [TestCase(Role.User)]
    [TestCase(Role.Creator)]
    [TestCase(Role.Admin)]
    public async Task Create_LetsAnyoneWriteACommunityGuide(Role role)
    {
        using HttpClient client = CreateClient(await AddUserAsync("Ravah", role));

        using HttpResponseMessage response = await client.PostAsJsonAsync("/api/guides", NewGuide());

        Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.Created));
    }

    [TestCase(Role.User)]
    [TestCase(Role.Admin)]
    public async Task Create_Returns404_ForABannedUser(Role role)
    {
        using HttpClient client = CreateClient(await AddUserAsync("Ravah", role, isBanned: true));

        using HttpResponseMessage response = await client.PostAsJsonAsync("/api/guides", NewGuide());

        Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.NotFound));
    }

    [TestCase(Role.User, "General", HttpStatusCode.NotFound)]
    [TestCase(Role.Creator, "Eternal", HttpStatusCode.NotFound)]
    [TestCase(Role.Admin, "General", HttpStatusCode.Created)]
    [TestCase(Role.Admin, "Eternal", HttpStatusCode.Created)]
    public async Task Create_LetsOnlyAnAdminWriteAGeneralOrEternalGuide(Role role, string category, HttpStatusCode expected)
    {
        using HttpClient client = CreateClient(await AddUserAsync("Ravah", role));

        using HttpResponseMessage response = await client.PostAsJsonAsync("/api/guides", NewGuide(category));

        Assert.That(response.StatusCode, Is.EqualTo(expected));
    }

    [Test]
    public async Task Create_SavesTheThumbnail_AndShowsItInTheListAndTheGuide()
    {
        using HttpClient client = CreateClient(await AddUserAsync("Ravah"));

        using HttpResponseMessage response = await client.PostAsJsonAsync("/api/guides", new { title = "Ravah 101", summary = "Summary", body = "Body", category = "Community", template = "community-general", thumbnail = "eternal/dahla" });
        GuideDetails? read = await client.GetFromJsonAsync<GuideDetails>(response.Headers.Location!.ToString(), Json);
        using JsonDocument list = JsonDocument.Parse(await client.GetStringAsync("/api/guides"));

        using (Assert.EnterMultipleScope())
        {
            Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.Created));
            Assert.That(read?.Thumbnail, Is.EqualTo("eternal/dahla"));
            Assert.That(list.RootElement.GetProperty("items")[0].GetProperty("thumbnail").GetString(), Is.EqualTo("eternal/dahla"));
        }
    }

    [TestCase(null)]
    [TestCase("")]
    public async Task Create_LeavesTheThumbnailNull_WhenItIsEmptyOrLeftOut(string? thumbnail)
    {
        using HttpClient client = CreateClient(await AddUserAsync("Ravah"));

        using HttpResponseMessage response = await client.PostAsJsonAsync("/api/guides", new { title = "Ravah 101", summary = "Summary", body = "Body", category = "Community", template = "community-general", thumbnail });
        GuideDetails? read = await client.GetFromJsonAsync<GuideDetails>(response.Headers.Location!.ToString(), Json);

        using (Assert.EnterMultipleScope())
        {
            Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.Created));
            Assert.That(read?.Thumbnail, Is.Null);
        }
    }

    [TestCase("../secret")]
    [TestCase("Eternal/Dahla")]
    [TestCase("https://example.com/a.png")]
    [TestCase("eternal/dahla/extra")]
    [TestCase("eternal/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa")]
    public async Task Create_Returns400_ForAThumbnailThatIsNotAKey(string thumbnail)
    {
        using HttpClient client = CreateClient(await AddUserAsync("Ravah"));

        using HttpResponseMessage response = await client.PostAsJsonAsync("/api/guides", new { title = "Ravah 101", summary = "Summary", body = "Body", category = "Community", template = "community-general", thumbnail });

        Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.BadRequest));
    }

    [Test]
    public async Task Update_ChangesTheThumbnail_AndAnEditThatSendsNoneClearsIt()
    {
        User author = await AddUserAsync("Ravah");
        using HttpClient client = CreateClient(author);
        await AddGuideAsync(author, "Ravah 101", Morning);
        object edit = new { title = "Ravah 101", summary = "Summary", body = "Body" };

        using HttpResponseMessage chosen = await client.PutAsJsonAsync("/api/guides/ravah-101", new { title = "Ravah 101", summary = "Summary", body = "Body", thumbnail = "map/floor-2" });
        GuideDetails? withThumbnail = await chosen.Content.ReadFromJsonAsync<GuideDetails>(Json);
        using HttpResponseMessage cleared = await client.PutAsJsonAsync("/api/guides/ravah-101", edit);
        GuideDetails? withNone = await cleared.Content.ReadFromJsonAsync<GuideDetails>(Json);

        using (Assert.EnterMultipleScope())
        {
            Assert.That(withThumbnail?.Thumbnail, Is.EqualTo("map/floor-2"));
            Assert.That(withNone?.Thumbnail, Is.Null);
        }
    }

    [Test]
    public async Task SaveDraft_KeepsTheThumbnail()
    {
        User author = await AddUserAsync("Ravah");
        using HttpClient client = CreateClient(author);
        await AddGuideAsync(author, "Ravah 101", Morning, isPublished: false);

        using HttpResponseMessage response = await client.PutAsJsonAsync("/api/guides/drafts/ravah-101", new { title = "Ravah 101", body = "Body", thumbnail = "artwork/concept-art-5" });
        GuideDetails? saved = await response.Content.ReadFromJsonAsync<GuideDetails>(Json);

        Assert.That(saved?.Thumbnail, Is.EqualTo("artwork/concept-art-5"));
    }

    [Test]
    public async Task Create_Returns400_WithNoCategory()
    {
        using HttpClient client = CreateClient(await AddUserAsync("Ravah"));

        using HttpResponseMessage response = await client.PostAsJsonAsync("/api/guides", new { title = "Ravah 101", summary = "Summary", body = "Body" });

        Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.BadRequest));
    }

    [Test]
    public async Task Create_Returns400_WithNoTemplate()
    {
        using HttpClient client = CreateClient(await AddUserAsync("Ravah"));

        using HttpResponseMessage response = await client.PostAsJsonAsync("/api/guides", new { title = "Ravah 101", summary = "Summary", body = "Body", category = "Community" });

        Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.BadRequest));
    }

    [TestCase("Beginners")]
    [TestCase("community_general")]
    [TestCase("https://example.com")]
    [TestCase("aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa")]
    public async Task Create_Returns400_ForATemplateThatIsNotAKey(string template)
    {
        using HttpClient client = CreateClient(await AddUserAsync("Ravah"));

        using HttpResponseMessage response = await client.PostAsJsonAsync("/api/guides", new { title = "Ravah 101", summary = "Summary", body = "Body", category = "Community", template });

        Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.BadRequest));
    }

    [Test]
    public async Task Create_SavesTheTemplate_AndAnEditKeepsIt()
    {
        using HttpClient client = CreateClient(await AddUserAsync("Ravah"));

        using HttpResponseMessage created = await client.PostAsJsonAsync("/api/guides", new { title = "Ravah 101", summary = "Summary", body = "Body", category = "Community", template = "community-eternal" });
        using HttpResponseMessage updated = await client.PutAsJsonAsync("/api/guides/ravah-101", new { title = "Ravah 101", summary = "Summary", body = "Other" });

        GuideDetails? guide = await updated.Content.ReadFromJsonAsync<GuideDetails>(Json);
        Assert.That((await created.Content.ReadFromJsonAsync<GuideDetails>(Json))?.Template, Is.EqualTo("community-eternal"));
        Assert.That(guide?.Template, Is.EqualTo("community-eternal"));
    }

    [Test]
    public async Task Create_Returns404_WithNoReason_UntilTheAuthorChoosesAUsername()
    {
        using HttpClient client = CreateClient(await AddUserAsync(null));

        using HttpResponseMessage response = await client.PostAsJsonAsync("/api/guides", NewGuide());
        JsonElement problem = await response.Content.ReadFromJsonAsync<JsonElement>();

        using (Assert.EnterMultipleScope())
        {
            Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.NotFound));
            Assert.That(problem.TryGetProperty("detail", out _), Is.False);
        }
    }

    [TestCase("", "Getting started.", "Body")]
    [TestCase("   ", "Getting started.", "Body")]
    [TestCase(null, "Getting started.", "Body")]
    [TestCase("Ravah 101", "", "Body")]
    [TestCase("Ravah 101", "Getting started.", " \n ")]
    public async Task Create_Returns400_ForAMissingField(string? title, string summary, string body)
    {
        using HttpClient client = CreateClient(await AddUserAsync("Ravah"));

        using HttpResponseMessage response = await client.PostAsJsonAsync("/api/guides", new { title, summary, body, category = "Community", template = "community-general" });

        Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.BadRequest));
    }

    [TestCase(61, 300, false)]
    [TestCase(60, 301, false)]
    [TestCase(60, 300, true)]
    public async Task Create_CapsTheTitleAt60_AndTheSummaryAt300(int titleLength, int summaryLength, bool isCreated)
    {
        using HttpClient client = CreateClient(await AddUserAsync("Ravah"));

        using HttpResponseMessage response = await client.PostAsJsonAsync("/api/guides", new
        {
            title = new string('t', titleLength),
            summary = new string('s', summaryLength),
            body = "Body",
            category = "Community",
            template = "community-general",
        });

        Assert.That(response.StatusCode, Is.EqualTo(isCreated ? HttpStatusCode.Created : HttpStatusCode.BadRequest));
    }

    [TestCase(20000, true)]
    [TestCase(20001, false)]
    public async Task Create_CapsTheBodyAt20000(int bodyLength, bool isCreated)
    {
        using HttpClient client = CreateClient(await AddUserAsync("Ravah"));

        using HttpResponseMessage response = await client.PostAsJsonAsync("/api/guides", new
        {
            title = "Ravah 101",
            summary = "Summary",
            body = new string('b', bodyLength),
            category = "Community",
            template = "community-general",
        });

        Assert.That(response.StatusCode, Is.EqualTo(isCreated ? HttpStatusCode.Created : HttpStatusCode.BadRequest));
    }

    [Test]
    public async Task Update_ReplacesTheContents_AndKeepsTheAuthorCategoryAndPublishDate()
    {
        User author = await AddUserAsync("Ravah");
        int id = await AddGuideAsync(author, "Ravah 101", Morning);
        using HttpClient client = CreateClient(author);

        using HttpResponseMessage response = await client.PutAsJsonAsync("/api/guides/ravah-101", new
        {
            title = " Ranked basics ",
            summary = "What to know first.",
            body = "Play safe.",
            category = "General",
            template = "community-general",
        });
        GuideDetails? updated = await response.Content.ReadFromJsonAsync<GuideDetails>(Json);

        using (Assert.EnterMultipleScope())
        {
            Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.OK));
            Assert.That(updated?.Id, Is.EqualTo(id));
            Assert.That(updated?.Slug, Is.EqualTo("ravah-101"));
            Assert.That(updated?.Title, Is.EqualTo("Ranked basics"));
            Assert.That(updated?.Summary, Is.EqualTo("What to know first."));
            Assert.That(updated?.Body, Is.EqualTo("Play safe."));
            Assert.That(updated?.Category, Is.EqualTo(GuideCategory.Community));
            Assert.That(updated?.Author, Is.EqualTo("Ravah"));
            Assert.That(updated?.PublishedAt, Is.EqualTo(Morning));
            Assert.That(updated?.UpdatedAt, Is.EqualTo(_factory.Clock.GetUtcNow()).Within(TimeSpan.FromMinutes(1)));
        }
    }

    [Test]
    public async Task Update_LetsAnAuthorWithNoSpecialRoleEditTheirGuide_EvenAGeneralOne()
    {
        User author = await AddUserAsync("Ravah", Role.User);
        await AddGuideAsync(author, "Ravah 101", Morning, category: GuideCategory.General);
        using HttpClient client = CreateClient(author);

        using HttpResponseMessage response = await client.PutAsJsonAsync("/api/guides/ravah-101", NewGuide());

        Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.OK));
    }

    [Test]
    public async Task Update_Returns404_ForAnotherCreatorsGuide_AndChangesNothing()
    {
        await AddGuideAsync(await AddUserAsync("Ravah"), "Ravah 101", Morning);
        using HttpClient client = CreateClient(await AddUserAsync("Vaton"));

        using HttpResponseMessage response = await client.PutAsJsonAsync("/api/guides/ravah-101", NewGuide());
        GuideDetails? guide = await client.GetFromJsonAsync<GuideDetails>("/api/guides/ravah-101", Json);

        using (Assert.EnterMultipleScope())
        {
            Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.NotFound));
            Assert.That(guide?.Title, Is.EqualTo("Ravah 101"));
        }
    }

    [Test]
    public async Task Update_LetsAnAdminEditAnyGuide()
    {
        await AddGuideAsync(await AddUserAsync("Ravah"), "Ravah 101", Morning);
        using HttpClient client = CreateClient(await AddUserAsync("Admin", Role.Admin));

        using HttpResponseMessage response = await client.PutAsJsonAsync("/api/guides/ravah-101", NewGuide());
        GuideDetails? updated = await response.Content.ReadFromJsonAsync<GuideDetails>(Json);

        using (Assert.EnterMultipleScope())
        {
            Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.OK));
            Assert.That(updated?.Title, Is.EqualTo("Ranked basics"));
            Assert.That(updated?.Author, Is.EqualTo("Ravah"));
        }
    }

    [Test]
    public async Task Update_Returns404_ForAnUnknownGuide()
    {
        using HttpClient client = CreateClient(await AddUserAsync("Ravah"));

        using HttpResponseMessage response = await client.PutAsJsonAsync("/api/guides/no-such-guide", NewGuide());

        Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.NotFound));
    }

    [Test]
    public async Task Update_ValidatesLikeCreate()
    {
        User author = await AddUserAsync("Ravah");
        await AddGuideAsync(author, "Ravah 101", Morning);
        using HttpClient client = CreateClient(author);

        using HttpResponseMessage response = await client.PutAsJsonAsync("/api/guides/ravah-101", new { title = "", summary = "Summary", body = "Body" });

        Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.BadRequest));
    }

    [Test]
    public async Task Delete_RemovesTheGuide()
    {
        User author = await AddUserAsync("Ravah");
        await AddGuideAsync(author, "Ravah 101", Morning);
        using HttpClient client = CreateClient(author);

        using HttpResponseMessage response = await client.DeleteAsync("/api/guides/ravah-101");
        using HttpResponseMessage read = await client.GetAsync("/api/guides/ravah-101");

        using (Assert.EnterMultipleScope())
        {
            Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.NoContent));
            Assert.That(read.StatusCode, Is.EqualTo(HttpStatusCode.NotFound));
        }
    }

    [TestCase(Role.Creator, HttpStatusCode.NotFound)]
    [TestCase(Role.Admin, HttpStatusCode.NoContent)]
    public async Task Delete_LetsOnlyAnAdminDeleteSomeoneElsesGuide(Role role, HttpStatusCode expected)
    {
        await AddGuideAsync(await AddUserAsync("Ravah"), "Ravah 101", Morning);
        using HttpClient client = CreateClient(await AddUserAsync("Vaton", role));

        using HttpResponseMessage response = await client.DeleteAsync("/api/guides/ravah-101");

        Assert.That(response.StatusCode, Is.EqualTo(expected));
    }

    [TestCase(GuideCategory.General, Role.User, HttpStatusCode.NotFound)]
    [TestCase(GuideCategory.Eternal, Role.Creator, HttpStatusCode.NotFound)]
    [TestCase(GuideCategory.General, Role.Admin, HttpStatusCode.NoContent)]
    public async Task Delete_LetsOnlyAnAdminDeleteAGeneralOrEternalGuide_NotItsAuthor(GuideCategory category, Role role, HttpStatusCode expected)
    {
        User author = await AddUserAsync("Ravah", role);
        await AddGuideAsync(author, "Ravah 101", Morning, category: category);
        using HttpClient client = CreateClient(author);

        using HttpResponseMessage response = await client.DeleteAsync("/api/guides/ravah-101");

        Assert.That(response.StatusCode, Is.EqualTo(expected));
    }

    [Test]
    public async Task Delete_Returns404_ForAnUnknownGuide()
    {
        using HttpClient client = CreateClient(await AddUserAsync("Ravah"));

        using HttpResponseMessage response = await client.DeleteAsync("/api/guides/no-such-guide");

        Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.NotFound));
    }

    [Test]
    public async Task CreateDraft_SavesItUnfinished_ForItsAuthorAlone()
    {
        User author = await AddUserAsync("Ravah", Role.User);
        using HttpClient client = CreateClient(author);

        using HttpResponseMessage response = await client.PostAsJsonAsync("/api/guides/drafts", new { title = " Half a guide ", body = " Some of it. ", category = "Community", template = "community-general" });
        GuideDetails? created = await response.Content.ReadFromJsonAsync<GuideDetails>(Json);
        using HttpClient stranger = CreateClient();
        using HttpResponseMessage read = await stranger.GetAsync($"/api/guides/{created?.Slug}");

        using (Assert.EnterMultipleScope())
        {
            Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.Created));
            Assert.That(created?.IsPublished, Is.False);
            Assert.That(created?.Title, Is.EqualTo("Half a guide"));
            Assert.That(created?.Summary, Is.Empty);
            Assert.That(created?.Body, Is.EqualTo("Some of it."));
            Assert.That(created?.CanEdit, Is.True);
            Assert.That(created?.CanDelete, Is.True);
            Assert.That(read.StatusCode, Is.EqualTo(HttpStatusCode.NotFound));
        }
    }

    [TestCase("", "Some of it.")]
    [TestCase("   ", "Some of it.")]
    [TestCase("Half a guide", "")]
    public async Task CreateDraft_Returns400_WithNoTitleOrBody(string title, string body)
    {
        using HttpClient client = CreateClient(await AddUserAsync("Ravah"));

        using HttpResponseMessage response = await client.PostAsJsonAsync("/api/guides/drafts", new { title, body, category = "Community", template = "community-general" });

        Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.BadRequest));
    }

    [Test]
    public async Task CreateDraft_Returns404_ForAGeneralGuide_UnlessAnAdminStartsIt()
    {
        object draft = new { title = "Half a guide", body = "Some of it.", category = "General", template = "community-general" };
        using HttpClient user = CreateClient(await AddUserAsync("Ravah", Role.User));
        using HttpClient admin = CreateClient(await AddUserAsync("Admin", Role.Admin));

        using HttpResponseMessage refused = await user.PostAsJsonAsync("/api/guides/drafts", draft);
        using HttpResponseMessage allowed = await admin.PostAsJsonAsync("/api/guides/drafts", draft);

        using (Assert.EnterMultipleScope())
        {
            Assert.That(refused.StatusCode, Is.EqualTo(HttpStatusCode.NotFound));
            Assert.That(allowed.StatusCode, Is.EqualTo(HttpStatusCode.Created));
        }
    }

    [Test]
    public async Task GetDrafts_ListsTheUsersOwn_MostRecentlySavedFirst()
    {
        User author = await AddUserAsync("Ravah");
        await AddGuideAsync(author, "Published", Morning.AddDays(3));
        await AddGuideAsync(author, "Older", Morning, isPublished: false);
        int saved = await AddGuideAsync(author, "Saved last", Morning.AddDays(1), isPublished: false);
        await AddGuideAsync(author, "Newer", Morning.AddDays(2), isPublished: false);
        await AddGuideAsync(await AddUserAsync("Vaton"), "Someone else's", Morning.AddDays(4), isPublished: false);
        using HttpClient client = CreateClient(author);

        using HttpResponseMessage save = await client.PutAsJsonAsync("/api/guides/drafts/saved-last", new { title = "Saved last", body = "More of it." });
        List<GuideSummary>? drafts = await client.GetFromJsonAsync<List<GuideSummary>>("/api/guides/drafts", Json);

        Assert.That(drafts!.Select(draft => draft.Title), Is.EqualTo(new[] { "Saved last", "Newer", "Older" }));
    }

    [Test]
    public async Task GetDrafts_Returns401_WhenNoOneIsSignedIn()
    {
        using HttpClient client = CreateClient();

        using HttpResponseMessage response = await client.GetAsync("/api/guides/drafts");

        Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.Unauthorized));
    }

    [Test]
    public async Task Drafts_StayOutOfEveryListSearchAndTheSitemap()
    {
        User author = await AddUserAsync("Ravah");
        await AddGuideAsync(author, "Secret plans", Morning, isPublished: false);
        using HttpClient client = CreateClient(author);

        string sitemap = await client.GetStringAsync("/sitemap.xml");
        List<SearchResult>? results = await client.GetFromJsonAsync<List<SearchResult>>("/api/system/search?q=secret", Json);
        List<string>? authors = await client.GetFromJsonAsync<List<string>>("/api/guides/authors", Json);

        using (Assert.EnterMultipleScope())
        {
            Assert.That(await TitlesOfAsync(client, ""), Is.Empty);
            Assert.That(await TitlesOfAsync(client, "?author=Ravah"), Is.Empty);
            Assert.That(await TitlesOfAsync(client, "?category=community"), Is.Empty);
            Assert.That(await TitlesOfAsync(client, "?search=secret"), Is.Empty);
            Assert.That(results, Is.Empty);
            Assert.That(authors, Is.Empty);
            Assert.That(sitemap, Does.Not.Contain("/guides/secret-plans<"));
        }
    }

    [TestCase(Role.User, false)]
    [TestCase(Role.Admin, false)]
    public async Task Get_ShowsADraftOnlyToItsAuthor_NotEvenAnAdmin(Role role, bool isBanned)
    {
        User author = await AddUserAsync("Ravah");
        await AddGuideAsync(author, "Half a guide", Morning, isPublished: false);
        using HttpClient mine = CreateClient(author);
        using HttpClient theirs = CreateClient(await AddUserAsync("Vaton", role, isBanned));

        // The author's read fills the cache, which mustn't hand it on.
        using HttpResponseMessage first = await mine.GetAsync("/api/guides/half-a-guide");
        using HttpResponseMessage second = await theirs.GetAsync("/api/guides/half-a-guide");

        using (Assert.EnterMultipleScope())
        {
            Assert.That(first.StatusCode, Is.EqualTo(HttpStatusCode.OK));
            Assert.That(second.StatusCode, Is.EqualTo(HttpStatusCode.NotFound));
        }
    }

    [Test]
    public async Task Get_HidesADraftFromItsBannedAuthor()
    {
        User author = await AddUserAsync("Ravah", isBanned: true);
        await AddGuideAsync(author, "Half a guide", Morning, isPublished: false);
        using HttpClient client = CreateClient(author);

        using HttpResponseMessage response = await client.GetAsync("/api/guides/half-a-guide");

        Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.NotFound));
    }

    [Test]
    public async Task SaveDraft_ReplacesTheContents_AndKeepsItADraft()
    {
        User author = await AddUserAsync("Ravah");
        await AddGuideAsync(author, "Half a guide", Morning, isPublished: false);
        using HttpClient client = CreateClient(author);

        using HttpResponseMessage response = await client.PutAsJsonAsync("/api/guides/drafts/half-a-guide", new { title = "Most of a guide", summary = "", body = "More of it." });
        GuideDetails? saved = await response.Content.ReadFromJsonAsync<GuideDetails>(Json);

        using (Assert.EnterMultipleScope())
        {
            Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.OK));
            Assert.That(saved?.Slug, Is.EqualTo("half-a-guide"));
            Assert.That(saved?.Title, Is.EqualTo("Most of a guide"));
            Assert.That(saved?.Body, Is.EqualTo("More of it."));
            Assert.That(saved?.IsPublished, Is.False);
            Assert.That(await TitlesOfAsync(client, ""), Is.Empty);
        }
    }

    [Test]
    public async Task SaveDraft_Returns404_ForAPublishedGuide_WhichCanNotBecomeADraftAgain()
    {
        User author = await AddUserAsync("Ravah");
        await AddGuideAsync(author, "Ravah 101", Morning);
        using HttpClient client = CreateClient(author);

        using HttpResponseMessage response = await client.PutAsJsonAsync("/api/guides/drafts/ravah-101", new { title = "Half a guide", body = "Some of it." });

        Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.NotFound));
    }

    [TestCase(Role.Creator)]
    [TestCase(Role.Admin)]
    public async Task WritingToADraft_Returns404_ForAnyoneButItsAuthor(Role role)
    {
        await AddGuideAsync(await AddUserAsync("Ravah"), "Half a guide", Morning, isPublished: false);
        using HttpClient client = CreateClient(await AddUserAsync("Vaton", role));

        using HttpResponseMessage save = await client.PutAsJsonAsync("/api/guides/drafts/half-a-guide", new { title = "Mine", body = "Mine." });
        using HttpResponseMessage publish = await client.PutAsJsonAsync("/api/guides/half-a-guide", NewGuide());
        using HttpResponseMessage delete = await client.DeleteAsync("/api/guides/half-a-guide");

        using (Assert.EnterMultipleScope())
        {
            Assert.That(save.StatusCode, Is.EqualTo(HttpStatusCode.NotFound));
            Assert.That(publish.StatusCode, Is.EqualTo(HttpStatusCode.NotFound));
            Assert.That(delete.StatusCode, Is.EqualTo(HttpStatusCode.NotFound));
        }
    }

    [Test]
    public async Task Update_PublishesADraft_AsNew()
    {
        User author = await AddUserAsync("Ravah");
        await AddGuideAsync(author, "Half a guide", Morning, isPublished: false);
        using HttpClient client = CreateClient(author);
        using HttpResponseMessage save = await client.PutAsJsonAsync("/api/guides/drafts/half-a-guide", new { title = "Most of a guide", body = "More of it." });

        using HttpResponseMessage response = await client.PutAsJsonAsync("/api/guides/half-a-guide", NewGuide());
        GuideDetails? published = await response.Content.ReadFromJsonAsync<GuideDetails>(Json);
        using HttpClient stranger = CreateClient();

        using (Assert.EnterMultipleScope())
        {
            Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.OK));
            Assert.That(published?.IsPublished, Is.True);
            Assert.That(published?.Slug, Is.EqualTo("half-a-guide"));
            Assert.That(published?.Title, Is.EqualTo("Ranked basics"));
            Assert.That(published?.PublishedAt, Is.EqualTo(_factory.Clock.GetUtcNow()).Within(TimeSpan.FromMinutes(1)));
            Assert.That(published?.UpdatedAt, Is.Null);
            Assert.That(await TitlesOfAsync(stranger, ""), Is.EqualTo(new[] { "Ranked basics" }));
            Assert.That(await client.GetFromJsonAsync<List<GuideSummary>>("/api/guides/drafts", Json), Is.Empty);
        }
    }

    [Test]
    public async Task Update_NeedsAWholeGuide_ToPublishADraft()
    {
        User author = await AddUserAsync("Ravah");
        await AddGuideAsync(author, "Half a guide", Morning, isPublished: false);
        using HttpClient client = CreateClient(author);

        using HttpResponseMessage response = await client.PutAsJsonAsync("/api/guides/half-a-guide", new { title = "Half a guide", summary = "", body = "Some of it." });

        Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.BadRequest));
    }

    [Test]
    public async Task Delete_LetsAnAdminsAuthorDeleteTheirGeneralDraft()
    {
        User author = await AddUserAsync("Ravah", Role.User);
        await AddGuideAsync(author, "Half a guide", Morning, category: GuideCategory.General, isPublished: false);
        using HttpClient client = CreateClient(author);

        using HttpResponseMessage response = await client.DeleteAsync("/api/guides/half-a-guide");

        Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.NoContent));
    }

    [Test]
    public async Task ADraft_CanNotBeCommentedOn_Rated_OrReported()
    {
        int id = await AddGuideAsync(await AddUserAsync("Ravah"), "Half a guide", Morning, isPublished: false);
        using HttpClient client = CreateClient(await AddUserAsync("Vaton"));

        using HttpResponseMessage comment = await client.PostAsJsonAsync($"/api/comments/guides/{id}", new { body = "Hi" });
        using HttpResponseMessage rating = await client.PutAsJsonAsync($"/api/ratings/guides/{id}", new { value = 5 });
        using HttpResponseMessage report = await client.PostAsync($"/api/reports/guides/{id}", null);

        using (Assert.EnterMultipleScope())
        {
            Assert.That(comment.StatusCode, Is.EqualTo(HttpStatusCode.NotFound));
            Assert.That(rating.StatusCode, Is.EqualTo(HttpStatusCode.NotFound));
            Assert.That(report.StatusCode, Is.EqualTo(HttpStatusCode.NotFound));
        }
    }

    [TestCase("![Shot](https://example.com/shot.png)")]
    [TestCase("![The map](/images/map.webp)")]
    [TestCase("[Arkheron](https://www.arkheron.com)")]
    [TestCase("[Arkheron](arkheron.com)")]
    [TestCase("See www.arkheron.com")]
    public async Task Create_Returns404_WithNoReason_ForARegularUsersRichMarkdown(string body)
    {
        using HttpClient client = CreateClient(await AddUserAsync("Ravah", Role.User));

        using HttpResponseMessage response = await client.PostAsJsonAsync("/api/guides", NewGuide(body: body));
        JsonElement problem = await response.Content.ReadFromJsonAsync<JsonElement>();

        using (Assert.EnterMultipleScope())
        {
            Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.NotFound));
            Assert.That(problem.TryGetProperty("detail", out _), Is.False);
            Assert.That(await TitlesOfAsync(client, ""), Is.Empty);
        }
    }

    [TestCase(Role.Creator)]
    [TestCase(Role.Admin)]
    public async Task Create_LetsACreatorOrAdminUseRichMarkdown(Role role)
    {
        const string body = "![Shot](https://example.com/shot.png)\n\n[Arkheron](https://www.arkheron.com)";
        using HttpClient client = CreateClient(await AddUserAsync("Ravah", role));

        using HttpResponseMessage response = await client.PostAsJsonAsync("/api/guides", NewGuide(body: body));
        GuideDetails? created = await response.Content.ReadFromJsonAsync<GuideDetails>(Json);

        using (Assert.EnterMultipleScope())
        {
            Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.Created));
            Assert.That(created?.Body, Is.EqualTo(body));
        }
    }

    [Test]
    [TestCase("Read [Ravah](/eternals/ravah) first.")]
    [TestCase("Use @item:ringblade first.")]
    [TestCase("Try @build:ravah-tank")]
    public async Task Create_LetsARegularUserLinkWithinThisSiteAndEmbed(string body)
    {
        using HttpClient client = CreateClient(await AddUserAsync("Ravah", Role.User));

        using HttpResponseMessage response = await client.PostAsJsonAsync("/api/guides", NewGuide(body: body));

        Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.Created));
    }

    [Test]
    public async Task CreateDraft_Returns404_ForARegularUsersRichMarkdown()
    {
        using HttpClient client = CreateClient(await AddUserAsync("Ravah", Role.User));

        using HttpResponseMessage response = await client.PostAsJsonAsync("/api/guides/drafts", new { title = "Half a guide", body = "![Shot](/shot.png)", category = "Community", template = "community-general" });

        using (Assert.EnterMultipleScope())
        {
            Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.NotFound));
            Assert.That(await client.GetFromJsonAsync<List<GuideSummary>>("/api/guides/drafts", Json), Is.Empty);
        }
    }

    [Test]
    public async Task SaveDraft_Returns404_ForARegularUsersRichMarkdown_AndChangesNothing()
    {
        User author = await AddUserAsync("Ravah", Role.User);
        await AddGuideAsync(author, "Half a guide", Morning, isPublished: false);
        using HttpClient client = CreateClient(author);

        using HttpResponseMessage response = await client.PutAsJsonAsync("/api/guides/drafts/half-a-guide", new { title = "Half a guide", body = "See https://example.com" });
        GuideDetails? draft = await client.GetFromJsonAsync<GuideDetails>("/api/guides/half-a-guide", Json);

        using (Assert.EnterMultipleScope())
        {
            Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.NotFound));
            Assert.That(draft?.Body, Is.EqualTo("Body"));
        }
    }

    [Test]
    public async Task Update_Returns404_ForARegularUsersRichMarkdown_AndChangesNothing()
    {
        User author = await AddUserAsync("Ravah", Role.User);
        await AddGuideAsync(author, "Ravah 101", Morning);
        using HttpClient client = CreateClient(author);

        using HttpResponseMessage response = await client.PutAsJsonAsync("/api/guides/ravah-101", NewGuide(body: "See https://example.com first."));
        GuideDetails? guide = await client.GetFromJsonAsync<GuideDetails>("/api/guides/ravah-101", Json);

        using (Assert.EnterMultipleScope())
        {
            Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.NotFound));
            Assert.That(guide?.Body, Is.EqualTo("Body"));
        }
    }

    [Test]
    public async Task Update_Returns404_WhenARegularUserPublishesADraftWithRichMarkdown()
    {
        User author = await AddUserAsync("Ravah", Role.User);
        await AddGuideAsync(author, "Half a guide", Morning, body: "![Shot](/shot.png)", isPublished: false);
        using HttpClient client = CreateClient(author);

        using HttpResponseMessage response = await client.PutAsJsonAsync("/api/guides/half-a-guide", NewGuide(body: "![Shot](/shot.png)"));
        GuideDetails? draft = await client.GetFromJsonAsync<GuideDetails>("/api/guides/half-a-guide", Json);

        using (Assert.EnterMultipleScope())
        {
            Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.NotFound));
            Assert.That(draft?.IsPublished, Is.False);
        }
    }

    [Test]
    public async Task Update_NeedsARegularUserToRemoveRichMarkdownAlreadyInTheirGuide()
    {
        User author = await AddUserAsync("Ravah", Role.User);
        await AddGuideAsync(author, "Ravah 101", Morning, body: "![Shot](/shot.png)");
        using HttpClient client = CreateClient(author);

        using HttpResponseMessage kept = await client.PutAsJsonAsync("/api/guides/ravah-101", NewGuide(body: "![Shot](/shot.png)\n\nPlay safe."));
        using HttpResponseMessage removed = await client.PutAsJsonAsync("/api/guides/ravah-101", NewGuide(body: "Play safe."));

        using (Assert.EnterMultipleScope())
        {
            Assert.That(kept.StatusCode, Is.EqualTo(HttpStatusCode.NotFound));
            Assert.That(removed.StatusCode, Is.EqualTo(HttpStatusCode.OK));
        }
    }

    [Test]
    public async Task Update_LetsAnAdminUseRichMarkdownInARegularUsersGuide()
    {
        await AddGuideAsync(await AddUserAsync("Ravah", Role.User), "Ravah 101", Morning);
        using HttpClient client = CreateClient(await AddUserAsync("Admin", Role.Admin));

        using HttpResponseMessage response = await client.PutAsJsonAsync("/api/guides/ravah-101", NewGuide(body: "![Shot](/shot.png)"));

        Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.OK));
    }

    [TestCase(GuideCategory.General)]
    [TestCase(GuideCategory.Eternal)]
    public async Task Update_LimitsOnlyCommunityGuides_SoARegularAuthorKeepsTheirImages(GuideCategory category)
    {
        User author = await AddUserAsync("Ravah", Role.User);
        await AddGuideAsync(author, "Ravah 101", Morning, category: category);
        using HttpClient client = CreateClient(author);

        using HttpResponseMessage response = await client.PutAsJsonAsync("/api/guides/ravah-101", NewGuide(body: "![Shot](/shot.png)"));

        Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.OK));
    }

    private static object NewGuide(string category = "Community", string body = "Play safe.")
    {
        return new { title = "Ranked basics", summary = "What to know first.", body, category, template = "community-general" };
    }

    private static string Words(int count)
    {
        return string.Join(' ', Enumerable.Repeat("word", count));
    }

    private static async Task<List<string>> TitlesOfAsync(HttpClient client, string query)
    {
        PagedResults<GuideSummary>? page = await client.GetFromJsonAsync<PagedResults<GuideSummary>>($"/api/guides{query}", Json);
        return page!.Items.Select(guide => guide.Title).ToList();
    }

    private async Task<User> AddUserAsync(string? username, Role role = Role.Creator, bool isBanned = false)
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

    private async Task<int> AddGuideAsync(User author, string title, DateTimeOffset publishedAt, string body = "Body", GuideCategory category = GuideCategory.Community, bool isPublished = true)
    {
        using IServiceScope scope = _factory.Services.CreateScope();
        TowerDbContext db = scope.ServiceProvider.GetRequiredService<TowerDbContext>();
        Guide guide = new Guide
        {
            Slug = title.ToSlug(),
            AuthorId = author.Id,
            Title = title,
            Summary = $"{title}, in short.",
            Body = body,
            Category = category,
            IsPublished = isPublished,
            PublishedAt = publishedAt,
        };
        db.Guides.Add(guide);
        await db.SaveChangesAsync();
        return guide.Id;
    }

    private static async Task<List<string>> GetTrendingTitlesAsync(HttpClient client)
    {
        PagedResults<GuideSummary>? results = await client.GetFromJsonAsync<PagedResults<GuideSummary>>("/api/guides?sort=trending", Json);
        return results!.Items.Select(guide => guide.Title).ToList();
    }

    // Each from a user of its own, as a user rates a guide only once.
    private async Task AddRatingsAsync(int guideId, DateTimeOffset ratedAt, params short[] values)
    {
        using IServiceScope scope = _factory.Services.CreateScope();
        TowerDbContext db = scope.ServiceProvider.GetRequiredService<TowerDbContext>();
        foreach (short value in values)
        {
            User rater = await AddUserAsync(null, Role.User);
            db.GuideRatings.Add(new GuideRating { GuideId = guideId, UserId = rater.Id, Value = value, RatedAt = ratedAt });
        }

        await db.SaveChangesAsync();
    }

    private async Task AddCommentsAsync(int guideId, User author, params DateTimeOffset[] publishedAt)
    {
        using IServiceScope scope = _factory.Services.CreateScope();
        TowerDbContext db = scope.ServiceProvider.GetRequiredService<TowerDbContext>();
        db.GuideComments.AddRange(publishedAt.Select(date => new GuideComment { GuideId = guideId, AuthorId = author.Id, Body = "Nice.", PublishedAt = date }));
        await db.SaveChangesAsync();
    }

    private async Task AddGuidesAsync(User author, int count)
    {
        using IServiceScope scope = _factory.Services.CreateScope();
        TowerDbContext db = scope.ServiceProvider.GetRequiredService<TowerDbContext>();
        db.Guides.AddRange(Enumerable.Range(0, count).Select(index => new Guide
        {
            Slug = $"guide-{index}",
            AuthorId = author.Id,
            Title = $"Guide {index}",
            Summary = "Summary",
            Body = "Body",
            PublishedAt = Morning.AddMinutes(index),
        }));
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
