using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Serialization;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Tower.Server.Enums;
using Tower.Server.Models.Entities;
using Tower.Server.Models.Responses;
using Tower.Server.Models.Steam;
using Tower.Server.Utilities;
using Tower.Server.Utilities.Extensions;

namespace Tower.Server.Tests;

public class NewsTests
{
    private const string TowerHubOfficial = "TowerHub Official";

    private static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web)
    {
        Converters = { new JsonStringEnumConverter(allowIntegerValues: false) },
    };

    private static readonly DateTimeOffset Morning = new(2026, 10, 15, 9, 0, 0, TimeSpan.Zero);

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

    // The API reads and writes through its own connection, so these tests commit their rows.
    [TearDown]
    public async Task ResetAsync()
    {
        await _factory.ResetAsync();
    }

    [Test]
    public async Task Get_ImportsArkheronsAnnouncementsFromSteam_AsNewsByArkheronOfficial()
    {
        _factory.Steam.IsOnline = true;
        _factory.Steam.Announcements.AddRange([
            Announcement("1846651706683120", "0.23.0c (Hotfix) Patch Notes", Morning, "[p][b]We've deployed a hotfix.[/b][/p][list][*][p]Fixed a crash.[/p][/*][/list]"),
            Announcement("1844751498225686", "Crossplay Beta is Live!", Morning.AddDays(1), "[h3][b]Up First[/b][/h3][p]Spires is on, all weekend long.[/p]"),
            Announcement("1839041357025593", "Closed Beta Fixes", Morning.AddDays(-1), "[p]A few improvements.[/p]", ["patchnotes"]),
        ]);
        using HttpClient client = _factory.CreateClient();

        PagedResults<NewsArticleSummary>? news = await client.GetFromJsonAsync<PagedResults<NewsArticleSummary>>("/api/news", Json);

        using (Assert.EnterMultipleScope())
        {
            Assert.That(news!.Total, Is.EqualTo(3));
            Assert.That(news.Items, Is.EqualTo(new[]
            {
                new NewsArticleSummary("crossplay-beta-is-live", NewsCategory.Announcement, "Crossplay Beta is Live!", "Spires is on, all weekend long.", "Arkheron Official", Morning.AddDays(1), null, 1),
                new NewsArticleSummary("0-23-0c-hotfix-patch-notes", NewsCategory.PatchNotes, "0.23.0c (Hotfix) Patch Notes", "We've deployed a hotfix. Fixed a crash.", "Arkheron Official", Morning, null, 1),
                new NewsArticleSummary("closed-beta-fixes", NewsCategory.PatchNotes, "Closed Beta Fixes", "A few improvements.", "Arkheron Official", Morning.AddDays(-1), null, 1),
            }));
            Assert.That(await BodyAsync("crossplay-beta-is-live"), Is.EqualTo("### Up First\n\nSpires is on, all weekend long."));
        }
    }

    [Test]
    public async Task Get_GivesEachArticleItsCoverArt_FromSteamsEventsPage()
    {
        _factory.Steam.IsOnline = true;
        _factory.Steam.Announcements.AddRange([
            Announcement("1", "With art", Morning, "[p]Art.[/p]"),
            Announcement("2", "Without art", Morning.AddDays(1), "[p]No art.[/p]"),
        ]);
        _factory.Steam.Covers["1"] = "968f3a1574d26347d89fa01a07a33749143ae509.png";
        using HttpClient client = _factory.CreateClient();

        PagedResults<NewsArticleSummary>? news = await client.GetFromJsonAsync<PagedResults<NewsArticleSummary>>("/api/news", Json);

        Assert.That(news!.Items.Select(article => article.ImageUrl), Is.EqualTo(new[]
        {
            null,
            "https://clan.akamai.steamstatic.com/images/45783223/968f3a1574d26347d89fa01a07a33749143ae509.png",
        }));
    }

    [Test]
    public async Task Get_AddsCoverArtToArticlesImportedWithoutIt()
    {
        _factory.Steam.IsOnline = true;
        _factory.Steam.Announcements.Add(Announcement("1", "Old news", Morning, "[p]Old.[/p]"));
        using HttpClient client = _factory.CreateClient();
        await client.GetStringAsync("/api/news");

        _factory.Steam.Covers["1"] = "968f3a1574d26347d89fa01a07a33749143ae509.png";
        _factory.Clock.Advance(TimeSpan.FromMinutes(30));
        PagedResults<NewsArticleSummary>? news = await client.GetFromJsonAsync<PagedResults<NewsArticleSummary>>("/api/news", Json);

        Assert.That(news!.Items[0].ImageUrl, Does.EndWith("/45783223/968f3a1574d26347d89fa01a07a33749143ae509.png"));
    }

    [Test]
    public async Task Get_ImportsTheArticlesWithoutCoverArt_WhenSteamsEventsPageCantBeRead()
    {
        _factory.Steam.IsOnline = true;
        _factory.Steam.Announcements.Add(Announcement("1", "Old news", Morning, "[p]Old.[/p]"));
        _factory.Steam.EventsAreDown = true;
        using HttpClient client = _factory.CreateClient();

        PagedResults<NewsArticleSummary>? news = await client.GetFromJsonAsync<PagedResults<NewsArticleSummary>>("/api/news", Json);

        using (Assert.EnterMultipleScope())
        {
            Assert.That(news!.Items.Select(article => article.Title), Is.EqualTo(new[] { "Old news" }));
            Assert.That(news.Items[0].ImageUrl, Is.Null);
        }
    }

    [Test]
    public async Task GetArticle_ReturnsTheWholeArticle_FoundBySlugIgnoringCase()
    {
        _factory.Steam.IsOnline = true;
        _factory.Steam.Announcements.Add(Announcement("1", "Crossplay Beta is Live!", Morning, "[h3][b]Up First[/b][/h3][p]Spires is on.[/p]"));
        _factory.Steam.Covers["1"] = "968f3a1574d26347d89fa01a07a33749143ae509.png";
        using HttpClient client = _factory.CreateClient();
        await client.GetStringAsync("/api/news");

        NewsArticleDetails? article = await client.GetFromJsonAsync<NewsArticleDetails>("/api/news/Crossplay-Beta-Is-Live", Json);

        Assert.That(article, Is.EqualTo(new NewsArticleDetails(
            article!.Id,
            "crossplay-beta-is-live",
            NewsCategory.Announcement,
            "Crossplay Beta is Live!",
            "Spires is on.",
            "Arkheron Official",
            Morning,
            "https://clan.akamai.steamstatic.com/images/45783223/968f3a1574d26347d89fa01a07a33749143ae509.png",
            "### Up First\n\nSpires is on.")));
    }

    [Test]
    public async Task GetArticle_Returns404_ForAnUnknownArticle()
    {
        using HttpClient client = _factory.CreateClient();

        using HttpResponseMessage response = await client.GetAsync("/api/news/no-such-article");

        Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.NotFound));
    }

    [Test]
    public async Task GetArticle_ServesTheCachedArticle_For24Hours()
    {
        await AddArticleAsync("Cached", Morning, NewsCategory.News);
        using HttpClient client = _factory.CreateClient();
        await GetBodyAsync(client, "cached");

        await SetBodyAsync("cached", "Edited");
        string whileCached = await GetBodyAsync(client, "cached");
        _factory.Clock.Advance(TimeSpan.FromHours(24) - TimeSpan.FromMinutes(1));
        string justBeforeExpiry = await GetBodyAsync(client, "CACHED");
        _factory.Clock.Advance(TimeSpan.FromMinutes(1));
        string afterExpiry = await GetBodyAsync(client, "cached");

        using (Assert.EnterMultipleScope())
        {
            Assert.That(whileCached, Is.EqualTo("Body"));
            Assert.That(justBeforeExpiry, Is.EqualTo("Body"));
            Assert.That(afterExpiry, Is.EqualTo("Edited"));
        }
    }

    [Test]
    public async Task GetArticle_CachesTenArticles_DroppingTheLeastRecentlyRead()
    {
        await AddArticlesAsync(11);
        using HttpClient client = _factory.CreateClient();
        for (int number = 1; number <= 10; number++)
        {
            await GetBodyAsync(client, $"Article {number}".ToSlug());
        }

        // Reading article 1 again leaves article 2 the least recently read, so reading article 11 drops it.
        await GetBodyAsync(client, "article-1");
        await GetBodyAsync(client, "article-11");
        await SetBodyAsync("article-1", "Edited");
        await SetBodyAsync("article-2", "Edited");

        using (Assert.EnterMultipleScope())
        {
            Assert.That(await GetBodyAsync(client, "article-1"), Is.EqualTo("Body"));
            Assert.That(await GetBodyAsync(client, "article-2"), Is.EqualTo("Edited"));
        }
    }

    [Test]
    public async Task Get_DropsFromTheCache_OnlyTheArticlesAnImportChanged()
    {
        _factory.Steam.IsOnline = true;
        _factory.Steam.Announcements.AddRange([
            Announcement("1", "Changed on Steam", Morning, "[p]Before.[/p]"),
            Announcement("2", "Left alone", Morning.AddDays(1), "[p]Same.[/p]"),
        ]);
        using HttpClient client = _factory.CreateClient();
        await client.GetStringAsync("/api/news");
        await GetBodyAsync(client, "changed-on-steam");
        await GetBodyAsync(client, "left-alone");

        _factory.Steam.Announcements[0] = Announcement("1", "Changed on Steam", Morning, "[p]After.[/p]");
        _factory.Clock.Advance(TimeSpan.FromMinutes(30));
        await client.GetStringAsync("/api/news");
        // Told apart from the changed article, which the import reloads, by an edit the cache can't have seen.
        await SetBodyAsync("left-alone", "Edited");

        using (Assert.EnterMultipleScope())
        {
            Assert.That(await GetBodyAsync(client, "changed-on-steam"), Is.EqualTo("After."));
            Assert.That(await GetBodyAsync(client, "left-alone"), Is.EqualTo("Same."));
        }
    }

    [Test]
    public async Task Get_GivesAnnouncementsWithTheSameTitle_SlugsOfTheirOwn_TheFirstKeepingThePlainOne()
    {
        _factory.Steam.IsOnline = true;
        _factory.Steam.Announcements.AddRange([
            Announcement("1", "Community Nights", Morning, "[p]Thursday.[/p]"),
            Announcement("2", "Community Nights", Morning.AddDays(7), "[p]Thursday again.[/p]"),
        ]);
        using HttpClient client = _factory.CreateClient();

        PagedResults<NewsArticleSummary>? news = await client.GetFromJsonAsync<PagedResults<NewsArticleSummary>>("/api/news", Json);

        Assert.That(news!.Items.Select(article => article.Slug), Is.EqualTo(new[] { "community-nights-2", "community-nights" }));
    }

    [Test]
    public async Task Get_ReadsBackThroughSteam_OnlyUntilItReachesAnAnnouncementItHas()
    {
        _factory.Steam.IsOnline = true;
        _factory.Steam.Announcements.AddRange(Enumerable.Range(1, 30).Select(day => Announcement($"{day}", $"This Week in Arkheron {day}", Morning.AddDays(day), "[p]Recap.[/p]")));
        using HttpClient client = _factory.CreateClient();
        int requests = _factory.Steam.Requests;

        PagedResults<NewsArticleSummary>? first = await client.GetFromJsonAsync<PagedResults<NewsArticleSummary>>("/api/news", Json);
        int firstRequests = _factory.Steam.Requests - requests;
        _factory.Steam.Announcements.Add(Announcement("31", "This Week in Arkheron 31", Morning.AddDays(31), "[p]Recap.[/p]"));
        _factory.Clock.Advance(TimeSpan.FromMinutes(30));
        PagedResults<NewsArticleSummary>? second = await client.GetFromJsonAsync<PagedResults<NewsArticleSummary>>("/api/news", Json);

        using (Assert.EnterMultipleScope())
        {
            Assert.That(first!.Total, Is.EqualTo(30));
            // A page of 25, then the rest, from the one the first page ended on, and the cover art.
            Assert.That(firstRequests, Is.EqualTo(3));
            Assert.That(second!.Total, Is.EqualTo(31));
            Assert.That(second.Items[0].Title, Is.EqualTo("This Week in Arkheron 31"));
            // The first page already has announcements it imported, so it and the cover art are all it reads.
            Assert.That(_factory.Steam.Requests - requests - firstRequests, Is.EqualTo(2));
        }
    }

    [Test]
    public async Task Get_TakesEditsMadeOnSteam_ButKeepsTheSlug()
    {
        _factory.Steam.IsOnline = true;
        _factory.Steam.Announcements.Add(Announcement("1", "0.23.0 Patch Notes", Morning, "[p]Fixed a crash.[/p]"));
        using HttpClient client = _factory.CreateClient();
        await client.GetStringAsync("/api/news");

        _factory.Steam.Announcements[0] = Announcement("1", "0.23.0 Patch Notes (Updated)", Morning, "[p]Fixed two crashes.[/p]");
        _factory.Clock.Advance(TimeSpan.FromMinutes(30));
        PagedResults<NewsArticleSummary>? news = await client.GetFromJsonAsync<PagedResults<NewsArticleSummary>>("/api/news", Json);

        using (Assert.EnterMultipleScope())
        {
            Assert.That(news!.Total, Is.EqualTo(1));
            Assert.That(news.Items[0].Slug, Is.EqualTo("0-23-0-patch-notes"));
            Assert.That(news.Items[0].Title, Is.EqualTo("0.23.0 Patch Notes (Updated)"));
            Assert.That(news.Items[0].Summary, Is.EqualTo("Fixed two crashes."));
        }
    }

    [Test]
    public async Task Get_ChecksSteamAgain_OnlyOnceItsBeen30Minutes()
    {
        _factory.Steam.IsOnline = true;
        using HttpClient client = _factory.CreateClient();
        int requests = _factory.Steam.Requests;

        await client.GetStringAsync("/api/news");
        int requestsWhenCold = _factory.Steam.Requests - requests;
        _factory.Clock.Advance(TimeSpan.FromMinutes(29));
        await client.GetStringAsync("/api/news");
        int requestsWhileWarm = _factory.Steam.Requests - requests - requestsWhenCold;
        _factory.Clock.Advance(TimeSpan.FromMinutes(1));
        await client.GetStringAsync("/api/news");

        using (Assert.EnterMultipleScope())
        {
            Assert.That(requestsWhenCold, Is.EqualTo(1));
            Assert.That(requestsWhileWarm, Is.Zero);
            Assert.That(_factory.Steam.Requests - requests, Is.EqualTo(2));
        }
    }

    [Test]
    public async Task Get_ChecksSteamOnce_ForRequestsThatArriveTogether()
    {
        _factory.Steam.IsOnline = true;
        _factory.Steam.Announcements.Add(Announcement("1", "0.23.0 Patch Notes", Morning, "[p]Fixed a crash.[/p]"));
        using HttpClient client = _factory.CreateClient();
        int requests = _factory.Steam.Requests;

        PagedResults<NewsArticleSummary>?[] pages = await Task.WhenAll(Enumerable.Range(0, 10).Select(_ => client.GetFromJsonAsync<PagedResults<NewsArticleSummary>>("/api/news", Json)));

        using (Assert.EnterMultipleScope())
        {
            // The announcements, then the cover art.
            Assert.That(_factory.Steam.Requests, Is.EqualTo(requests + 2));
            Assert.That(pages.Select(page => page!.Total), Is.All.EqualTo(1));
        }
    }

    [Test]
    public async Task Get_ServesTheNewsItHas_WhenSteamIsDown()
    {
        await AddArticleAsync("Welcome to TowerHub", Morning, NewsCategory.News);
        using HttpClient client = _factory.CreateClient();
        int requests = _factory.Steam.Requests;

        PagedResults<NewsArticleSummary>? news = await client.GetFromJsonAsync<PagedResults<NewsArticleSummary>>("/api/news", Json);

        using (Assert.EnterMultipleScope())
        {
            Assert.That(_factory.Steam.Requests, Is.EqualTo(requests + 1));
            Assert.That(news!.Items.Select(article => article.Title), Is.EqualTo(new[] { "Welcome to TowerHub" }));
            Assert.That(news.Items[0].Author, Is.EqualTo(TowerHubOfficial));
        }
    }

    [Test]
    public async Task Get_ReturnsTheAskedForPage_NewestFirst_WithHowManyThereAreInAll()
    {
        await AddArticlesAsync(12);
        using HttpClient client = _factory.CreateClient();

        PagedResults<NewsArticleSummary>? news = await client.GetFromJsonAsync<PagedResults<NewsArticleSummary>>("/api/news?page=2&pageSize=5", Json);

        using (Assert.EnterMultipleScope())
        {
            Assert.That(news!.Items.Select(article => article.Title), Is.EqualTo(new[] { "Article 7", "Article 6", "Article 5", "Article 4", "Article 3" }));
            Assert.That(news.Total, Is.EqualTo(12));
        }
    }

    [TestCase(4)]
    [TestCase(int.MaxValue)]
    public async Task Get_ReturnsNoArticles_PastTheLastPage(int page)
    {
        await AddArticlesAsync(12);
        using HttpClient client = _factory.CreateClient();

        PagedResults<NewsArticleSummary>? news = await client.GetFromJsonAsync<PagedResults<NewsArticleSummary>>($"/api/news?page={page}&pageSize=5", Json);

        using (Assert.EnterMultipleScope())
        {
            Assert.That(news!.Items, Is.Empty);
            Assert.That(news.Total, Is.EqualTo(12));
        }
    }

    [TestCase("", 10)]
    [TestCase("?pageSize=2", 2)]
    [TestCase("?pageSize=0", 10)]
    [TestCase("?pageSize=100", 50)]
    public async Task Get_TakesTenByDefault_AndAtMostFifty(string query, int expected)
    {
        await AddArticlesAsync(51);
        using HttpClient client = _factory.CreateClient();

        PagedResults<NewsArticleSummary>? news = await client.GetFromJsonAsync<PagedResults<NewsArticleSummary>>($"/api/news{query}", Json);

        Assert.That(news!.Items, Has.Count.EqualTo(expected));
    }

    [Test]
    public async Task Get_SearchesTheTitles_IgnoringCase_AndNarrowsByCategory()
    {
        await AddArticleAsync("0.22.0 Patch Notes", Morning, NewsCategory.PatchNotes);
        await AddArticleAsync("0.23.0 Patch Notes", Morning.AddDays(7), NewsCategory.PatchNotes);
        await AddArticleAsync("Crossplay patch party", Morning.AddDays(8), NewsCategory.Announcement);
        await AddArticleAsync("100% uptime", Morning.AddDays(9), NewsCategory.Announcement);
        using HttpClient client = _factory.CreateClient();

        PagedResults<NewsArticleSummary>? search = await client.GetFromJsonAsync<PagedResults<NewsArticleSummary>>("/api/news?search=%20PATCH%20", Json);
        PagedResults<NewsArticleSummary>? both = await client.GetFromJsonAsync<PagedResults<NewsArticleSummary>>("/api/news?search=patch&category=PatchNotes", Json);
        // A % is the text, not LIKE's wildcard, which would match every title with a 0 in it.
        PagedResults<NewsArticleSummary>? wildcard = await client.GetFromJsonAsync<PagedResults<NewsArticleSummary>>("/api/news?search=0%25", Json);

        using (Assert.EnterMultipleScope())
        {
            Assert.That(search!.Items.Select(article => article.Title), Is.EqualTo(new[] { "Crossplay patch party", "0.23.0 Patch Notes", "0.22.0 Patch Notes" }));
            Assert.That(search.Total, Is.EqualTo(3));
            Assert.That(both!.Items.Select(article => article.Title), Is.EqualTo(new[] { "0.23.0 Patch Notes", "0.22.0 Patch Notes" }));
            Assert.That(both.Total, Is.EqualTo(2));
            Assert.That(wildcard!.Items.Select(article => article.Title), Is.EqualTo(new[] { "100% uptime" }));
        }
    }

    [Test]
    public async Task Get_SortsByTrending_TheMostCommentedOnInTheLastWeekFirst_ThenTheNewest()
    {
        DateTimeOffset now = _factory.Clock.GetUtcNow();
        await AddArticleAsync("Quiet", Morning.AddDays(3), NewsCategory.News);
        await AddArticleAsync("Busy last month", Morning.AddDays(2), NewsCategory.News);
        await AddArticleAsync("Talked about", Morning.AddDays(1), NewsCategory.News);
        await AddArticleAsync("Busy", Morning, NewsCategory.News);
        await AddCommentsAsync("busy-last-month", now.AddDays(-8), now.AddDays(-9), now.AddDays(-30));
        await AddCommentsAsync("talked-about", now.AddDays(-6));
        await AddCommentsAsync("busy", now.AddDays(-1), now.AddHours(-1));
        using HttpClient client = _factory.CreateClient();

        PagedResults<NewsArticleSummary>? news = await client.GetFromJsonAsync<PagedResults<NewsArticleSummary>>("/api/news?sort=trending", Json);

        Assert.That(news!.Items.Select(article => article.Title), Is.EqualTo(new[] { "Busy", "Talked about", "Quiet", "Busy last month" }));
    }

    [Test]
    public async Task Get_IgnoresTheTopSort_AsNewsHasNoRatings()
    {
        await AddArticlesAsync(3);
        using HttpClient client = _factory.CreateClient();

        PagedResults<NewsArticleSummary>? news = await client.GetFromJsonAsync<PagedResults<NewsArticleSummary>>("/api/news?sort=top", Json);

        Assert.That(news!.Items.Select(article => article.Title), Is.EqualTo(new[] { "Article 3", "Article 2", "Article 1" }));
    }

    [Test]
    public async Task Get_Returns400_ForAnUnknownCategory()
    {
        using HttpClient client = _factory.CreateClient();

        using HttpResponseMessage response = await client.GetAsync("/api/news?category=Rumors");

        Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.BadRequest));
    }

    private static SteamNewsItem Announcement(string gid, string title, DateTimeOffset postedAt, string contents, List<string>? tags = null)
    {
        return new SteamNewsItem(gid, title, contents, postedAt.ToUnixTimeSeconds(), tags);
    }

    private static async Task<string> GetBodyAsync(HttpClient client, string slug)
    {
        NewsArticleDetails? article = await client.GetFromJsonAsync<NewsArticleDetails>($"/api/news/{slug}", Json);
        return article!.Body;
    }

    // Straight to the database, so the cache can't know.
    private async Task SetBodyAsync(string slug, string body)
    {
        using IServiceScope scope = _factory.Services.CreateScope();
        TowerDbContext db = scope.ServiceProvider.GetRequiredService<TowerDbContext>();
        await db.NewsArticles.Where(article => article.Slug == slug).ExecuteUpdateAsync(setters => setters.SetProperty(article => article.Body, body));
    }

    private async Task<string> BodyAsync(string slug)
    {
        using IServiceScope scope = _factory.Services.CreateScope();
        return await scope.ServiceProvider.GetRequiredService<TowerDbContext>().NewsArticles.Where(article => article.Slug == slug).Select(article => article.Body).SingleAsync();
    }

    private async Task AddArticleAsync(string title, DateTimeOffset publishedAt, NewsCategory category)
    {
        using IServiceScope scope = _factory.Services.CreateScope();
        TowerDbContext db = scope.ServiceProvider.GetRequiredService<TowerDbContext>();
        db.NewsArticles.Add(await NewArticleAsync(db, title, publishedAt, category));
        await db.SaveChangesAsync();
    }

    // Each by TowerHub Official, one for each date.
    private async Task AddCommentsAsync(string slug, params DateTimeOffset[] publishedAt)
    {
        using IServiceScope scope = _factory.Services.CreateScope();
        TowerDbContext db = scope.ServiceProvider.GetRequiredService<TowerDbContext>();
        int articleId = await db.NewsArticles.Where(article => article.Slug == slug).Select(article => article.Id).SingleAsync();
        int authorId = await db.Users.Where(user => user.Username == TowerHubOfficial).Select(user => user.Id).SingleAsync();
        db.NewsComments.AddRange(publishedAt.Select(date => new NewsComment { NewsArticleId = articleId, AuthorId = authorId, Body = "Nice.", PublishedAt = date }));
        await db.SaveChangesAsync();
    }

    // Article 1 is the oldest.
    private async Task AddArticlesAsync(int count)
    {
        using IServiceScope scope = _factory.Services.CreateScope();
        TowerDbContext db = scope.ServiceProvider.GetRequiredService<TowerDbContext>();
        for (int number = 1; number <= count; number++)
        {
            db.NewsArticles.Add(await NewArticleAsync(db, $"Article {number}", Morning.AddDays(number), NewsCategory.News));
        }

        await db.SaveChangesAsync();
    }

    private static async Task<NewsArticle> NewArticleAsync(TowerDbContext db, string title, DateTimeOffset publishedAt, NewsCategory category)
    {
        return new NewsArticle
        {
            Slug = title.ToSlug(),
            Category = category,
            AuthorId = await db.Users.Where(user => user.Username == TowerHubOfficial).Select(user => user.Id).SingleAsync(),
            Title = title,
            Summary = $"{title}, in short.",
            Body = "Body",
            PublishedAt = publishedAt,
        };
    }
}
