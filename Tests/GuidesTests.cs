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
using Tower.Server.Utilities.Cache;

namespace Tower.Server.Tests;

public class GuidesTests
{
    private static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web)
    {
        Converters = { new JsonStringEnumConverter(allowIntegerValues: false) },
    };

    private static readonly DateTimeOffset Morning = new(2026, 10, 1, 9, 0, 0, TimeSpan.Zero);

    private TowerApiFactory _factory = null!;

    // Guides need eternals with versions, so the game is seeded once and only guides and users are cleared between tests.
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
        await db.Users.Where(user => user.SteamId > 2).ExecuteDeleteAsync();
        _factory.Services.GetRequiredService<GuideCache>().Invalidate();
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
    public async Task Search_FindsGuides_ByTitle_AndByTheirEternalsName()
    {
        User author = await AddUserAsync("Vaton");
        await AddGuideAsync(author, "Opening moves", Morning.AddDays(1), eternalSlug: "ravah");
        await AddGuideAsync(author, "Ravah tips", Morning);
        await AddGuideAsync(author, "Ranked basics", Morning.AddDays(2));
        using HttpClient client = CreateClient();

        List<SearchResult>? results = await client.GetFromJsonAsync<List<SearchResult>>("/api/system/search?q=ravah", Json);

        Assert.That(
            results!.Where(result => result.Kind == SearchResultKind.Guide).Select(result => result.Name),
            Is.EqualTo(new[] { "Opening moves", "Ravah tips" }));
    }

    [Test]
    public async Task Search_DoesNotMatchAGuide_ByTheMiddleOfItsEternalsName()
    {
        User author = await AddUserAsync("Vaton");
        await AddGuideAsync(author, "Opening moves", Morning, eternalSlug: "ravah");
        using HttpClient client = CreateClient();

        List<SearchResult>? results = await client.GetFromJsonAsync<List<SearchResult>>("/api/system/search?q=avah", Json);

        Assert.That(results!.Where(result => result.Kind == SearchResultKind.Guide), Is.Empty);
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
    public async Task GetList_GivesEachGuideItsByline_Eternal_AndReadingTime()
    {
        User author = await AddUserAsync("Ravah");
        await AddGuideAsync(author, "Ravah 101", Morning.AddDays(1), eternalSlug: "ravah", body: Words(500));
        await AddGuideAsync(author, "Ranked basics", Morning, body: "Play safe.");
        using HttpClient client = CreateClient();

        List<GuideSummary> guides = (await client.GetFromJsonAsync<PagedResults<GuideSummary>>("/api/guides", Json))!.Items;

        using (Assert.EnterMultipleScope())
        {
            Assert.That(guides[0].Author, Is.EqualTo("Ravah"));
            Assert.That(guides[0].Eternal, Is.EqualTo(new GuideEternal("ravah", "Ravah")));
            // 500 words at 200 a minute is 2.5, which rounds up.
            Assert.That(guides[0].ReadingMinutes, Is.EqualTo(3));
            Assert.That(guides[1].Eternal, Is.Null);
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
        await AddGuideAsync(author, "Opening moves", Morning.AddDays(3), eternalSlug: "ravah");
        await AddGuideAsync(author, "RAVAH tips", Morning.AddDays(2));
        await AddGuideAsync(author, "100% wins", Morning.AddDays(1));
        await AddGuideAsync(author, "1000 ways", Morning);
        using HttpClient client = CreateClient();

        using (Assert.EnterMultipleScope())
        {
            // Neither a guide's eternal nor its summary ("Opening moves, in short.") is searched.
            Assert.That(await TitlesOfAsync(client, "?search=ravah"), Is.EqualTo(new[] { "RAVAH tips" }));
            Assert.That(await TitlesOfAsync(client, "?search=short"), Is.Empty);
            Assert.That(await TitlesOfAsync(client, "?search=%20TIPS%20"), Is.EqualTo(new[] { "RAVAH tips" }));
            Assert.That(await TitlesOfAsync(client, "?search=00%25"), Is.EqualTo(new[] { "100% wins" }));
            Assert.That(await TitlesOfAsync(client, "?search=avah"), Is.EqualTo(new[] { "RAVAH tips" }));
        }
    }

    [Test]
    public async Task GetList_KeepsGuides_ByCategory_GeneralEternalOrAnEternalsSlug()
    {
        User author = await AddUserAsync("Vaton");
        await AddGuideAsync(author, "Ravah 101", Morning.AddDays(2), eternalSlug: "ravah");
        await AddGuideAsync(author, "Vaton 101", Morning.AddDays(1), eternalSlug: "vaton");
        await AddGuideAsync(author, "Ranked basics", Morning);
        using HttpClient client = CreateClient();

        using (Assert.EnterMultipleScope())
        {
            Assert.That(await TitlesOfAsync(client, "?category=general"), Is.EqualTo(new[] { "Ranked basics" }));
            Assert.That(await TitlesOfAsync(client, "?category=Eternal"), Is.EqualTo(new[] { "Ravah 101", "Vaton 101" }));
            Assert.That(await TitlesOfAsync(client, "?category=vaton"), Is.EqualTo(new[] { "Vaton 101" }));
            Assert.That(await TitlesOfAsync(client, "?category=nobody"), Is.Empty);
        }
    }

    [Test]
    public async Task GetList_CombinesFilters_AndCountsTheTotalAcrossPages()
    {
        User ravah = await AddUserAsync("Ravah");
        User vaton = await AddUserAsync("Vaton");
        await AddGuideAsync(ravah, "Combo one", Morning.AddDays(2), eternalSlug: "ravah");
        await AddGuideAsync(ravah, "Combo two", Morning.AddDays(1), eternalSlug: "ravah");
        await AddGuideAsync(vaton, "Combo three", Morning, eternalSlug: "ravah");
        await AddGuideAsync(ravah, "Combo general", Morning);
        using HttpClient client = CreateClient();

        PagedResults<GuideSummary>? page = await client.GetFromJsonAsync<PagedResults<GuideSummary>>("/api/guides?search=combo&category=ravah&author=ravah&pageSize=1", Json);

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

        using (Assert.EnterMultipleScope())
        {
            Assert.That(everyone, Is.EqualTo(new[] { "Ravah", "Vaton" }));
            Assert.That(narrowed, Is.EqualTo(new[] { "Vaton" }));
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
    public async Task Get_Returns404_ForAnUnknownGuide()
    {
        using HttpClient client = CreateClient();

        using HttpResponseMessage response = await client.GetAsync("/api/guides/999999");

        Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.NotFound));
    }

    [Test]
    public async Task Get_ReturnsTheWholeGuide_ThatNoOneSignedOutCanEdit()
    {
        User author = await AddUserAsync("Ravah");
        int id = await AddGuideAsync(author, "Ravah 101", Morning, eternalSlug: "ravah", body: "## Opening\nUse **The Parliament**.");
        using HttpClient client = CreateClient();

        GuideDetails? guide = await client.GetFromJsonAsync<GuideDetails>($"/api/guides/{id}", Json);

        using (Assert.EnterMultipleScope())
        {
            Assert.That(guide?.Title, Is.EqualTo("Ravah 101"));
            Assert.That(guide?.Summary, Is.EqualTo("Ravah 101, in short."));
            Assert.That(guide?.Body, Is.EqualTo("## Opening\nUse **The Parliament**."));
            Assert.That(guide?.Author, Is.EqualTo("Ravah"));
            Assert.That(guide?.Eternal, Is.EqualTo(new GuideEternal("ravah", "Ravah")));
            Assert.That(guide?.PublishedAt, Is.EqualTo(Morning));
            Assert.That(guide?.UpdatedAt, Is.Null);
            Assert.That(guide?.CanEdit, Is.False);
        }
    }

    [TestCase(Role.Creator, false, true)]
    [TestCase(Role.Admin, false, true)]
    // Demoted, or banned, after writing it.
    [TestCase(Role.User, false, false)]
    [TestCase(Role.Creator, true, false)]
    public async Task Get_SaysWhetherTheAuthorCanEdit(Role role, bool isBanned, bool canEdit)
    {
        User author = await AddUserAsync("Ravah", role, isBanned);
        int id = await AddGuideAsync(author, "Ravah 101", Morning);
        using HttpClient client = CreateClient(author);

        GuideDetails? guide = await client.GetFromJsonAsync<GuideDetails>($"/api/guides/{id}", Json);

        Assert.That(guide?.CanEdit, Is.EqualTo(canEdit));
    }

    [TestCase(Role.Creator, false)]
    [TestCase(Role.Admin, true)]
    public async Task Get_LetsOnlyAnAdminEditSomeoneElsesGuide(Role role, bool canEdit)
    {
        User author = await AddUserAsync("Ravah");
        int id = await AddGuideAsync(author, "Ravah 101", Morning);
        using HttpClient client = CreateClient(await AddUserAsync("Vaton", role));

        GuideDetails? guide = await client.GetFromJsonAsync<GuideDetails>($"/api/guides/{id}", Json);

        Assert.That(guide?.CanEdit, Is.EqualTo(canEdit));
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
            eternalSlug = "ravah",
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
            Assert.That(created?.Eternal, Is.EqualTo(new GuideEternal("ravah", "Ravah")));
            Assert.That(created?.PublishedAt, Is.EqualTo(_factory.Clock.GetUtcNow()).Within(TimeSpan.FromMinutes(1)));
            Assert.That(created?.UpdatedAt, Is.Null);
            Assert.That(created?.CanEdit, Is.True);
            Assert.That(read, Is.EqualTo(created));
        }
    }

    [Test]
    public async Task Create_PublishesAGeneralGuide_WithNoEternal()
    {
        using HttpClient client = CreateClient(await AddUserAsync("Ravah"));

        using HttpResponseMessage response = await client.PostAsJsonAsync("/api/guides", NewGuide(eternalSlug: null));
        GuideDetails? created = await response.Content.ReadFromJsonAsync<GuideDetails>(Json);

        using (Assert.EnterMultipleScope())
        {
            Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.Created));
            Assert.That(created?.Eternal, Is.Null);
        }
    }

    [Test]
    public async Task Create_Returns401_WhenNoOneIsSignedIn()
    {
        using HttpClient client = CreateClient();

        using HttpResponseMessage response = await client.PostAsJsonAsync("/api/guides", NewGuide());

        Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.Unauthorized));
    }

    [TestCase(Role.User, false)]
    [TestCase(Role.Creator, true)]
    [TestCase(Role.Admin, true)]
    public async Task Create_Returns403_ForAnyoneButACreatorOrAdminInGoodStanding(Role role, bool isBanned)
    {
        using HttpClient client = CreateClient(await AddUserAsync("Ravah", role, isBanned));

        using HttpResponseMessage response = await client.PostAsJsonAsync("/api/guides", NewGuide());

        Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.Forbidden));
    }

    [Test]
    public async Task Create_Returns403_UntilTheAuthorChoosesAUsername()
    {
        using HttpClient client = CreateClient(await AddUserAsync(null));

        using HttpResponseMessage response = await client.PostAsJsonAsync("/api/guides", NewGuide());
        JsonElement problem = await response.Content.ReadFromJsonAsync<JsonElement>();

        using (Assert.EnterMultipleScope())
        {
            Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.Forbidden));
            Assert.That(problem.GetProperty("detail").GetString(), Is.EqualTo("Choose a username before you publish a guide."));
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

        using HttpResponseMessage response = await client.PostAsJsonAsync("/api/guides", new { title, summary, body });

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
        });

        Assert.That(response.StatusCode, Is.EqualTo(isCreated ? HttpStatusCode.Created : HttpStatusCode.BadRequest));
    }

    [Test]
    public async Task Create_Returns400_ForAnUnknownEternal()
    {
        using HttpClient client = CreateClient(await AddUserAsync("Ravah"));

        using HttpResponseMessage response = await client.PostAsJsonAsync("/api/guides", NewGuide(eternalSlug: "nobody"));

        Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.BadRequest));
    }

    [Test]
    public async Task Update_ReplacesTheContents_AndKeepsTheAuthorAndPublishDate()
    {
        User author = await AddUserAsync("Ravah");
        int id = await AddGuideAsync(author, "Ravah 101", Morning, eternalSlug: "ravah");
        using HttpClient client = CreateClient(author);

        using HttpResponseMessage response = await client.PutAsJsonAsync($"/api/guides/{id}", new
        {
            title = " Ranked basics ",
            summary = "What to know first.",
            body = "Play safe.",
            eternalSlug = "vaton",
        });
        GuideDetails? updated = await response.Content.ReadFromJsonAsync<GuideDetails>(Json);

        using (Assert.EnterMultipleScope())
        {
            Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.OK));
            Assert.That(updated?.Id, Is.EqualTo(id));
            Assert.That(updated?.Title, Is.EqualTo("Ranked basics"));
            Assert.That(updated?.Summary, Is.EqualTo("What to know first."));
            Assert.That(updated?.Body, Is.EqualTo("Play safe."));
            Assert.That(updated?.Eternal?.Slug, Is.EqualTo("vaton"));
            Assert.That(updated?.Author, Is.EqualTo("Ravah"));
            Assert.That(updated?.PublishedAt, Is.EqualTo(Morning));
            Assert.That(updated?.UpdatedAt, Is.EqualTo(_factory.Clock.GetUtcNow()).Within(TimeSpan.FromMinutes(1)));
        }
    }

    [Test]
    public async Task Update_CanMakeAGuideGeneral()
    {
        User author = await AddUserAsync("Ravah");
        int id = await AddGuideAsync(author, "Ravah 101", Morning, eternalSlug: "ravah");
        using HttpClient client = CreateClient(author);

        using HttpResponseMessage response = await client.PutAsJsonAsync($"/api/guides/{id}", NewGuide(eternalSlug: null));
        GuideDetails? updated = await response.Content.ReadFromJsonAsync<GuideDetails>(Json);

        Assert.That(updated?.Eternal, Is.Null);
    }

    [Test]
    public async Task Update_Returns403_ForAnotherCreatorsGuide_AndChangesNothing()
    {
        int id = await AddGuideAsync(await AddUserAsync("Ravah"), "Ravah 101", Morning);
        using HttpClient client = CreateClient(await AddUserAsync("Vaton"));

        using HttpResponseMessage response = await client.PutAsJsonAsync($"/api/guides/{id}", NewGuide());
        GuideDetails? guide = await client.GetFromJsonAsync<GuideDetails>($"/api/guides/{id}", Json);

        using (Assert.EnterMultipleScope())
        {
            Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.Forbidden));
            Assert.That(guide?.Title, Is.EqualTo("Ravah 101"));
        }
    }

    [Test]
    public async Task Update_LetsAnAdminEditAnyGuide()
    {
        int id = await AddGuideAsync(await AddUserAsync("Ravah"), "Ravah 101", Morning);
        using HttpClient client = CreateClient(await AddUserAsync("Admin", Role.Admin));

        using HttpResponseMessage response = await client.PutAsJsonAsync($"/api/guides/{id}", NewGuide());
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

        using HttpResponseMessage response = await client.PutAsJsonAsync("/api/guides/999999", NewGuide());

        Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.NotFound));
    }

    [Test]
    public async Task Update_ValidatesLikeCreate()
    {
        User author = await AddUserAsync("Ravah");
        int id = await AddGuideAsync(author, "Ravah 101", Morning);
        using HttpClient client = CreateClient(author);

        using HttpResponseMessage response = await client.PutAsJsonAsync($"/api/guides/{id}", new { title = "", summary = "Summary", body = "Body" });

        Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.BadRequest));
    }

    [Test]
    public async Task Delete_RemovesTheGuide()
    {
        User author = await AddUserAsync("Ravah");
        int id = await AddGuideAsync(author, "Ravah 101", Morning);
        using HttpClient client = CreateClient(author);

        using HttpResponseMessage response = await client.DeleteAsync($"/api/guides/{id}");
        using HttpResponseMessage read = await client.GetAsync($"/api/guides/{id}");

        using (Assert.EnterMultipleScope())
        {
            Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.NoContent));
            Assert.That(read.StatusCode, Is.EqualTo(HttpStatusCode.NotFound));
        }
    }

    [TestCase(Role.Creator, HttpStatusCode.Forbidden)]
    [TestCase(Role.Admin, HttpStatusCode.NoContent)]
    public async Task Delete_LetsOnlyAnAdminDeleteSomeoneElsesGuide(Role role, HttpStatusCode expected)
    {
        int id = await AddGuideAsync(await AddUserAsync("Ravah"), "Ravah 101", Morning);
        using HttpClient client = CreateClient(await AddUserAsync("Vaton", role));

        using HttpResponseMessage response = await client.DeleteAsync($"/api/guides/{id}");

        Assert.That(response.StatusCode, Is.EqualTo(expected));
    }

    [Test]
    public async Task Delete_Returns404_ForAnUnknownGuide()
    {
        using HttpClient client = CreateClient(await AddUserAsync("Ravah"));

        using HttpResponseMessage response = await client.DeleteAsync("/api/guides/999999");

        Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.NotFound));
    }

    private static object NewGuide(string? eternalSlug = "ravah")
    {
        return new { title = "Ranked basics", summary = "What to know first.", body = "Play safe.", eternalSlug };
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
            SteamId = 76561198000000000 + await db.Users.CountAsync() + 1,
            Username = username,
            UserRole = role,
            IsBanned = isBanned,
        };
        db.Users.Add(user);
        await db.SaveChangesAsync();
        return user;
    }

    private async Task<int> AddGuideAsync(User author, string title, DateTimeOffset publishedAt, string? eternalSlug = null, string body = "Body")
    {
        using IServiceScope scope = _factory.Services.CreateScope();
        TowerDbContext db = scope.ServiceProvider.GetRequiredService<TowerDbContext>();
        Guide guide = new Guide
        {
            EternalId = eternalSlug is null ? null : await db.Eternals.Where(eternal => eternal.Slug == eternalSlug).Select(eternal => eternal.Id).SingleAsync(),
            AuthorId = author.Id,
            Title = title,
            Summary = $"{title}, in short.",
            Body = body,
            PublishedAt = publishedAt,
        };
        db.Guides.Add(guide);
        await db.SaveChangesAsync();
        return guide.Id;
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
            ClaimsIdentity identity = new ClaimsIdentity([new Claim(ClaimTypes.NameIdentifier, user.Id.ToString())], CookieAuthenticationDefaults.AuthenticationScheme);
            AuthenticationTicket ticket = new AuthenticationTicket(new ClaimsPrincipal(identity), CookieAuthenticationDefaults.AuthenticationScheme);
            client.DefaultRequestHeaders.Add("Cookie", $"{options.Cookie.Name}={options.TicketDataFormat.Protect(ticket)}");
        }

        return client;
    }
}
