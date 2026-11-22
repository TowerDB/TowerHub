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
using Tower.Server.Accessors;
using Tower.Server.Enums;
using Tower.Server.Models.Entities;
using Tower.Server.Models.Responses;
using Tower.Server.Utilities;
using Tower.Server.Utilities.Auth;
using Tower.Server.Utilities.Cache;

namespace Tower.Server.Tests;

public class ReportsTests
{
    /// <summary>A guide, build, comment or clip a test can report, with what the feed should say about it.</summary>
    private record Reportable(ReportTarget Target, int Id, string? Slug, int? CommentTargetId, string Text, ClipPlatform? Platform = null, string? VideoId = null);

    private static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web)
    {
        Converters = { new JsonStringEnumConverter(allowIntegerValues: false) },
    };

    private static readonly DateTimeOffset Morning = new(2026, 10, 1, 9, 0, 0, TimeSpan.Zero);

    private TowerApiFactory _factory = null!;

    // Builds need items with versions, so the game is seeded once and only the rows tests add are cleared between tests.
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

    // The API reads and writes through its own connection, so these tests commit their rows. Deleting a target deletes its
    // comments and reports.
    [TearDown]
    public async Task DeleteTargetsAndUsersAsync()
    {
        using IServiceScope scope = _factory.Services.CreateScope();
        TowerDbContext db = scope.ServiceProvider.GetRequiredService<TowerDbContext>();
        await db.Guides.ExecuteDeleteAsync();
        await db.Builds.ExecuteDeleteAsync();
        await db.NewsArticles.Where(article => article.SteamGid == null).ExecuteDeleteAsync();
        // TowerHub's own accounts come from the migrations, so they stay.
        await db.Users.Where(user => user.DiscordId > 2).ExecuteDeleteAsync();
        _factory.Services.GetRequiredService<GuideCache>().Invalidate();
        _factory.Services.GetRequiredService<BuildCache>().Invalidate();
    }

    [TestCase(ReportTarget.Guides)]
    [TestCase(ReportTarget.Builds)]
    [TestCase(ReportTarget.NewsComments)]
    [TestCase(ReportTarget.GuideComments)]
    [TestCase(ReportTarget.BuildComments)]
    [TestCase(ReportTarget.Clips)]
    public async Task Post_ReportsTheTarget_AndTheFeedListsItWithItsAuthor(ReportTarget target)
    {
        User author = await AddUserAsync("Ravah");
        Reportable reported = await AddTargetAsync(target, author);
        using HttpClient reporter = CreateClient(await AddUserAsync("Vaton"));
        using HttpClient admin = CreateClient(await AddUserAsync("Kasa", Role.Admin));

        using HttpResponseMessage response = await reporter.PostAsync(Url(reported), null);
        PagedResults<ReportedContent>? feed = await admin.GetFromJsonAsync<PagedResults<ReportedContent>>("/api/reports", Json);

        using (Assert.EnterMultipleScope())
        {
            Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.NoContent));
            Assert.That(feed?.Total, Is.EqualTo(1));
            Assert.That(feed?.Items.Select(item => item with { LastReportedAt = default }), Is.EqualTo(new[]
            {
                ExpectedContent(reported, author),
            }));
            Assert.That(feed?.Items[0].LastReportedAt, Is.EqualTo(_factory.Clock.GetUtcNow()).Within(TimeSpan.FromMinutes(1)));
        }
    }

    [Test]
    public async Task Post_CountsAUsersReportOnce_HoweverOftenTheySendIt()
    {
        Reportable comment = await AddTargetAsync(ReportTarget.GuideComments, await AddUserAsync("Ravah"));
        using HttpClient reporter = CreateClient(await AddUserAsync("Vaton"));
        using HttpClient admin = CreateClient(await AddUserAsync("Kasa", Role.Admin));

        using HttpResponseMessage first = await reporter.PostAsync(Url(comment), null);
        using HttpResponseMessage second = await reporter.PostAsync(Url(comment), null);
        PagedResults<ReportedContent>? feed = await admin.GetFromJsonAsync<PagedResults<ReportedContent>>("/api/reports", Json);

        using (Assert.EnterMultipleScope())
        {
            Assert.That(second.StatusCode, Is.EqualTo(HttpStatusCode.NoContent));
            Assert.That(feed?.Items.Single().ReportCount, Is.EqualTo(1));
        }
    }

    [Test]
    public async Task Get_ListsTheMostReportedFirst_ThenTheMostRecentlyReported()
    {
        User author = await AddUserAsync("Ravah");
        Reportable guide = await AddTargetAsync(ReportTarget.Guides, author);
        Reportable comment = await AddTargetAsync(ReportTarget.GuideComments, author);
        Reportable build = await AddTargetAsync(ReportTarget.Builds, author);
        using HttpClient first = CreateClient(await AddUserAsync("Vaton"));
        using HttpClient second = CreateClient(await AddUserAsync("Kasa"));
        using HttpClient admin = CreateClient(await AddUserAsync("Edani", Role.Admin));
        using HttpResponseMessage guideReport = await first.PostAsync(Url(guide), null);
        using HttpResponseMessage commentReport = await first.PostAsync(Url(comment), null);
        using HttpResponseMessage secondCommentReport = await second.PostAsync(Url(comment), null);
        _factory.Clock.Advance(TimeSpan.FromHours(1));
        using HttpResponseMessage buildReport = await first.PostAsync(Url(build), null);
        using HttpResponseMessage secondBuildReport = await second.PostAsync(Url(build), null);

        PagedResults<ReportedContent>? feed = await admin.GetFromJsonAsync<PagedResults<ReportedContent>>("/api/reports", Json);

        Assert.That(feed?.Items.Select(item => (item.Target, item.Id, item.ReportCount)), Is.EqualTo(new[]
        {
            (ReportTarget.Builds, build.Id, 2),
            (ReportTarget.GuideComments, comment.Id, 2),
            (ReportTarget.Guides, guide.Id, 1),
        }));
    }

    [Test]
    public async Task Get_PagesTheFeed()
    {
        User author = await AddUserAsync("Ravah");
        using HttpClient reporter = CreateClient(await AddUserAsync("Vaton"));
        using HttpClient admin = CreateClient(await AddUserAsync("Kasa", Role.Admin));
        for (int index = 0; index <= ReportAccessor.PageSize; index++)
        {
            using HttpResponseMessage response = await reporter.PostAsync(Url(await AddTargetAsync(ReportTarget.Guides, author)), null);
        }

        PagedResults<ReportedContent>? first = await admin.GetFromJsonAsync<PagedResults<ReportedContent>>("/api/reports", Json);
        PagedResults<ReportedContent>? second = await admin.GetFromJsonAsync<PagedResults<ReportedContent>>("/api/reports?page=2", Json);

        using (Assert.EnterMultipleScope())
        {
            Assert.That(first?.Items, Has.Count.EqualTo(ReportAccessor.PageSize));
            Assert.That(second?.Items, Has.Count.EqualTo(1));
            Assert.That(second?.Total, Is.EqualTo(ReportAccessor.PageSize + 1));
        }
    }

    [Test]
    public async Task Post_LetsAUserWithNoUsernameReport()
    {
        Reportable guide = await AddTargetAsync(ReportTarget.Guides, await AddUserAsync("Ravah"));
        using HttpClient client = CreateClient(await AddUserAsync(null));

        using HttpResponseMessage response = await client.PostAsync(Url(guide), null);

        Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.NoContent));
    }

    [Test]
    public async Task Post_Returns401_WhenNoOneIsSignedIn()
    {
        Reportable guide = await AddTargetAsync(ReportTarget.Guides, await AddUserAsync("Ravah"));
        using HttpClient client = CreateClient();

        using HttpResponseMessage response = await client.PostAsync(Url(guide), null);

        Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.Unauthorized));
    }

    [Test]
    public async Task Post_Returns404_ForABannedUser_AndCountsNothing()
    {
        Reportable guide = await AddTargetAsync(ReportTarget.Guides, await AddUserAsync("Ravah"));
        using HttpClient client = CreateClient(await AddUserAsync("Vaton", isBanned: true));

        using HttpResponseMessage response = await client.PostAsync(Url(guide), null);

        using (Assert.EnterMultipleScope())
        {
            Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.NotFound));
            Assert.That(await CountReportsAsync(), Is.Zero);
        }
    }

    [TestCase(ReportTarget.Guides)]
    [TestCase(ReportTarget.Builds)]
    [TestCase(ReportTarget.GuideComments)]
    [TestCase(ReportTarget.Clips)]
    public async Task Post_Returns404_ForTheAuthorsOwnWork(ReportTarget target)
    {
        User author = await AddUserAsync("Ravah");
        Reportable reported = await AddTargetAsync(target, author);
        using HttpClient client = CreateClient(author);

        using HttpResponseMessage response = await client.PostAsync(Url(reported), null);

        Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.NotFound));
    }

    [TestCase(ReportTarget.Guides)]
    [TestCase(ReportTarget.Builds)]
    [TestCase(ReportTarget.NewsComments)]
    [TestCase(ReportTarget.GuideComments)]
    [TestCase(ReportTarget.BuildComments)]
    [TestCase(ReportTarget.Clips)]
    public async Task Post_Returns404_ForAnUnknownTarget(ReportTarget target)
    {
        using HttpClient client = CreateClient(await AddUserAsync("Vaton"));

        using HttpResponseMessage response = await client.PostAsync(Url(new Reportable(target, 999999, null, null, "")), null);

        Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.NotFound));
    }

    [Test]
    public async Task Post_Returns404_ForAClipSubmittedThisWeek_WhichOnlyItsSubmitterHasSeen()
    {
        Reportable clip = await AddTargetAsync(ReportTarget.Clips, await AddUserAsync("Ravah"));
        using (IServiceScope scope = _factory.Services.CreateScope())
        {
            TowerDbContext db = scope.ServiceProvider.GetRequiredService<TowerDbContext>();
            await db.Clips.Where(candidate => candidate.Id == clip.Id)
                .ExecuteUpdateAsync(set => set.SetProperty(candidate => candidate.Week, ClipWeek.Current(_factory.Clock.GetUtcNow())));
        }

        using HttpClient client = CreateClient(await AddUserAsync("Vaton"));

        using HttpResponseMessage response = await client.PostAsync(Url(clip), null);

        using (Assert.EnterMultipleScope())
        {
            Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.NotFound));
            Assert.That(await CountReportsAsync(), Is.Zero);
        }
    }

    [Test]
    public async Task Post_Returns400_ForAnUnknownKindOfTarget()
    {
        using HttpClient client = CreateClient(await AddUserAsync("Vaton"));

        using HttpResponseMessage response = await client.PostAsync("/api/reports/news/1", null);

        Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.BadRequest));
    }

    [Test]
    public async Task Get_Returns401_WhenNoOneIsSignedIn()
    {
        using HttpClient client = CreateClient();

        using HttpResponseMessage response = await client.GetAsync("/api/reports");

        Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.Unauthorized));
    }

    [TestCase(Role.User, false)]
    [TestCase(Role.Creator, false)]
    [TestCase(Role.Admin, true)]
    public async Task Get_Returns404_ForAnyoneButAnAdminInGoodStanding(Role role, bool isBanned)
    {
        using HttpClient client = CreateClient(await AddUserAsync("Vaton", role, isBanned));

        using HttpResponseMessage response = await client.GetAsync("/api/reports");

        Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.NotFound));
    }

    [Test]
    public async Task Delete_DismissesEveryReport_AndLeavesTheTargetAlone()
    {
        Reportable comment = await AddTargetAsync(ReportTarget.GuideComments, await AddUserAsync("Ravah"));
        using HttpClient first = CreateClient(await AddUserAsync("Vaton"));
        using HttpClient second = CreateClient(await AddUserAsync("Kasa"));
        using HttpClient admin = CreateClient(await AddUserAsync("Edani", Role.Admin));
        using HttpResponseMessage firstReport = await first.PostAsync(Url(comment), null);
        using HttpResponseMessage secondReport = await second.PostAsync(Url(comment), null);

        using HttpResponseMessage response = await admin.DeleteAsync(Url(comment));
        PagedResults<ReportedContent>? feed = await admin.GetFromJsonAsync<PagedResults<ReportedContent>>("/api/reports", Json);
        using IServiceScope scope = _factory.Services.CreateScope();
        TowerDbContext db = scope.ServiceProvider.GetRequiredService<TowerDbContext>();

        using (Assert.EnterMultipleScope())
        {
            Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.NoContent));
            Assert.That(feed?.Total, Is.Zero);
            Assert.That(await db.GuideComments.AnyAsync(candidate => candidate.Id == comment.Id), Is.True);
        }
    }

    [Test]
    public async Task Post_CountsFromOneAgain_AfterTheReportsAreDismissed()
    {
        Reportable guide = await AddTargetAsync(ReportTarget.Guides, await AddUserAsync("Ravah"));
        using HttpClient reporter = CreateClient(await AddUserAsync("Vaton"));
        using HttpClient admin = CreateClient(await AddUserAsync("Kasa", Role.Admin));
        using HttpResponseMessage report = await reporter.PostAsync(Url(guide), null);
        using HttpResponseMessage dismissal = await admin.DeleteAsync(Url(guide));

        using HttpResponseMessage response = await reporter.PostAsync(Url(guide), null);
        PagedResults<ReportedContent>? feed = await admin.GetFromJsonAsync<PagedResults<ReportedContent>>("/api/reports", Json);

        Assert.That(feed?.Items.Single().ReportCount, Is.EqualTo(1));
    }

    [Test]
    public async Task Delete_Returns404_ForAnyoneButAnAdmin_AndKeepsTheReports()
    {
        Reportable guide = await AddTargetAsync(ReportTarget.Guides, await AddUserAsync("Ravah"));
        using HttpClient reporter = CreateClient(await AddUserAsync("Vaton"));
        using HttpResponseMessage report = await reporter.PostAsync(Url(guide), null);

        using HttpResponseMessage response = await reporter.DeleteAsync(Url(guide));

        using (Assert.EnterMultipleScope())
        {
            Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.NotFound));
            Assert.That(await CountReportsAsync(), Is.EqualTo(1));
        }
    }

    [Test]
    public async Task Delete_Returns401_WhenNoOneIsSignedIn()
    {
        Reportable guide = await AddTargetAsync(ReportTarget.Guides, await AddUserAsync("Ravah"));
        using HttpClient client = CreateClient();

        using HttpResponseMessage response = await client.DeleteAsync(Url(guide));

        Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.Unauthorized));
    }

    [Test]
    public async Task DeletingAComment_DeletesItsReports()
    {
        Reportable comment = await AddTargetAsync(ReportTarget.BuildComments, await AddUserAsync("Ravah"));
        using HttpClient reporter = CreateClient(await AddUserAsync("Vaton"));
        using HttpResponseMessage report = await reporter.PostAsync(Url(comment), null);
        using IServiceScope scope = _factory.Services.CreateScope();
        TowerDbContext db = scope.ServiceProvider.GetRequiredService<TowerDbContext>();

        await db.BuildComments.Where(candidate => candidate.Id == comment.Id).ExecuteDeleteAsync();

        Assert.That(await CountReportsAsync(), Is.Zero);
    }

    private static string Url(Reportable reported)
    {
        return $"/api/reports/{reported.Target.ToString().ToLowerInvariant()}/{reported.Id}";
    }

    private async Task<int> CountReportsAsync()
    {
        using IServiceScope scope = _factory.Services.CreateScope();
        TowerDbContext db = scope.ServiceProvider.GetRequiredService<TowerDbContext>();
        return await db.ReportTallies.SumAsync(tally => tally.Count);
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

    // Saved straight to the database. A comment goes on an article, guide or build of the same author's, and a clip is in the
    // round being voted on.
    private async Task<Reportable> AddTargetAsync(ReportTarget target, User author)
    {
        using IServiceScope scope = _factory.Services.CreateScope();
        TowerDbContext db = scope.ServiceProvider.GetRequiredService<TowerDbContext>();
        if (target == ReportTarget.Clips)
        {
            Clip clip = new Clip
            {
                SubmitterId = author.Id,
                Title = "Locked In",
                Platform = ClipPlatform.Twitch,
                VideoId = Guid.NewGuid().ToString("N"),
                Week = ClipWeek.Before(ClipWeek.Current(_factory.Clock.GetUtcNow())),
            };
            db.Clips.Add(clip);
            await db.SaveChangesAsync();
            return new Reportable(target, clip.Id, null, null, clip.Title, clip.Platform, clip.VideoId);
        }
        else if (target == ReportTarget.Guides || target == ReportTarget.GuideComments)
        {
            Guide guide = new Guide { Slug = Guid.NewGuid().ToString(), AuthorId = author.Id, Title = "Guide", Summary = "Summary", Body = "Body", PublishedAt = Morning };
            db.Guides.Add(guide);
            await db.SaveChangesAsync();
            return target == ReportTarget.Guides
                ? new Reportable(target, guide.Id, guide.Slug, null, guide.Title)
                : await AddCommentAsync(db, target, new GuideComment { GuideId = guide.Id, Body = "On a guide" }, author, guide.Id);
        }
        else if (target == ReportTarget.NewsComments)
        {
            NewsArticle article = new NewsArticle
            {
                Slug = $"article-{Guid.NewGuid():N}",
                Category = NewsCategory.Announcement,
                AuthorId = author.Id,
                Title = "Article",
                Summary = "Summary",
                Body = "Body",
                PublishedAt = Morning,
            };
            db.NewsArticles.Add(article);
            await db.SaveChangesAsync();
            return await AddCommentAsync(db, target, new NewsComment { NewsArticleId = article.Id, Body = "On the news" }, author, article.Id);
        }

        Dictionary<string, int> items = await db.Items.ToDictionaryAsync(item => item.Slug, item => item.Id);
        Build build = new Build
        {
            Slug = Guid.NewGuid().ToString(),
            AuthorId = author.Id,
            PatchId = await db.Patches.Select(patch => patch.Id).FirstAsync(),
            Name = "Shadow Hunter",
            Summary = "Pick targets off from the smoke.",
            CrownId = items["shadowsmoke-crown"],
            AmuletId = items["stalking-amulet"],
            FirstWeaponId = items["talonflight-crossbow"],
            SecondWeaponId = items["ringblade"],
            AnchorId = items["last-wish"],
            ConsumableId = items["health-potion"],
            PublishedAt = Morning,
        };
        db.Builds.Add(build);
        await db.SaveChangesAsync();
        return target == ReportTarget.Builds
            ? new Reportable(target, build.Id, build.Slug, null, build.Name)
            : await AddCommentAsync(db, target, new BuildComment { BuildId = build.Id, Body = "On a build" }, author, build.Id);
    }

    private static async Task<Reportable> AddCommentAsync(TowerDbContext db, ReportTarget target, Comment comment, User author, int commentTargetId)
    {
        comment.AuthorId = author.Id;
        comment.PublishedAt = Morning;
        db.Add(comment);
        await db.SaveChangesAsync();
        return new Reportable(target, comment.Id, null, commentTargetId, comment.Body);
    }

    // What the feed says about a target reported once, with its time left at the default.
    private static ReportedContent ExpectedContent(Reportable reported, User author)
    {
        switch (reported.Target)
        {
            case ReportTarget.Guides:
            case ReportTarget.Builds:
                return new ReportedPage
                {
                    Target = reported.Target,
                    Id = reported.Id,
                    AuthorId = author.Id,
                    Author = author.Username,
                    AvatarUrl = null,
                    Text = reported.Text,
                    ReportCount = 1,
                    LastReportedAt = default,
                    Slug = reported.Slug!,
                };
            case ReportTarget.Clips:
                return new ReportedClip
                {
                    Target = reported.Target,
                    Id = reported.Id,
                    AuthorId = author.Id,
                    Author = author.Username,
                    AvatarUrl = null,
                    Text = reported.Text,
                    ReportCount = 1,
                    LastReportedAt = default,
                    Platform = reported.Platform!.Value,
                    VideoId = reported.VideoId!,
                };
            default:
                return new ReportedComment
                {
                    Target = reported.Target,
                    Id = reported.Id,
                    AuthorId = author.Id,
                    Author = author.Username,
                    AvatarUrl = null,
                    Text = reported.Text,
                    ReportCount = 1,
                    LastReportedAt = default,
                    CommentTargetId = reported.CommentTargetId!.Value,
                };
        }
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
