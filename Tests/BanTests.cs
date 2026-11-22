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
using Tower.Server.Models.Requests;
using Tower.Server.Models.Responses;
using Tower.Server.Utilities;
using Tower.Server.Utilities.Auth;
using Tower.Server.Utilities.Cache;

namespace Tower.Server.Tests;

public class BanTests
{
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

    // The API reads and writes through its own connection, so these tests commit their rows. Deleting a user deletes their work.
    [TearDown]
    public async Task DeleteTargetsAndUsersAsync()
    {
        using IServiceScope scope = _factory.Services.CreateScope();
        TowerDbContext db = scope.ServiceProvider.GetRequiredService<TowerDbContext>();
        await db.NewsArticles.Where(article => article.SteamGid == null).ExecuteDeleteAsync();
        // TowerHub's own accounts come from the migrations, so they stay.
        await db.Users.Where(user => user.DiscordId > 2).ExecuteDeleteAsync();
        _factory.Services.GetRequiredService<GuideCache>().Invalidate();
        _factory.Services.GetRequiredService<BuildCache>().Invalidate();
    }

    [Test]
    public async Task Ban_BansTheUser_AndDeletesNothing_WhenNothingIsChecked()
    {
        User target = await AddUserAsync("Ravah");
        User other = await AddUserAsync("Vaton");
        await AddGuideAsync(target);
        await AddBuildAsync(target);
        int guide = await AddGuideAsync(other);
        await AddCommentAsync(CommentTarget.Guides, guide, target);
        await AddRatingAsync(RatingTarget.Guides, guide, target);
        await AddClipAsync(target);
        await AddClipRatingAsync(await AddClipAsync(other), target);
        using HttpClient admin = CreateClient(await AddUserAsync("Kasa", Role.Admin));

        using HttpResponseMessage response = await admin.PostAsJsonAsync(BanUrl(target), new BanRequest(false, false));
        using IServiceScope scope = _factory.Services.CreateScope();
        TowerDbContext db = scope.ServiceProvider.GetRequiredService<TowerDbContext>();

        using (Assert.EnterMultipleScope())
        {
            Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.NoContent));
            Assert.That(await db.Users.Where(user => user.Id == target.Id).Select(user => user.IsBanned).SingleAsync(), Is.True);
            Assert.That(await db.Guides.CountAsync(row => row.AuthorId == target.Id), Is.EqualTo(1));
            Assert.That(await db.Builds.CountAsync(row => row.AuthorId == target.Id), Is.EqualTo(1));
            Assert.That(await db.Clips.CountAsync(row => row.SubmitterId == target.Id), Is.EqualTo(1));
            Assert.That(await db.GuideComments.CountAsync(), Is.EqualTo(1));
            Assert.That(await db.GuideRatings.CountAsync(), Is.EqualTo(1));
            Assert.That(await db.ClipRatings.CountAsync(), Is.EqualTo(1));
        }
    }

    [Test]
    public async Task Ban_DeletesTheirCommentsEverywhere_TheRepliesToThem_AndTheirRatings_WhenAsked()
    {
        User target = await AddUserAsync("Ravah");
        User other = await AddUserAsync("Vaton");
        int article = await AddArticleAsync(other);
        int guide = await AddGuideAsync(other);
        int build = await AddBuildAsync(other);
        int targetsComment = await AddCommentAsync(CommentTarget.News, article, target);
        await AddCommentAsync(CommentTarget.News, article, other, parentId: targetsComment);
        int othersComment = await AddCommentAsync(CommentTarget.News, article, other);
        await AddCommentAsync(CommentTarget.Guides, guide, target);
        await AddCommentAsync(CommentTarget.Builds, build, target);
        await AddRatingAsync(RatingTarget.Guides, guide, target);
        await AddRatingAsync(RatingTarget.Builds, build, target);
        User mira = await AddUserAsync("Mira");
        await AddRatingAsync(RatingTarget.Builds, build, mira);
        int clip = await AddClipAsync(other);
        await AddClipRatingAsync(clip, target);
        await AddClipRatingAsync(clip, mira);
        await AddGuideAsync(target);
        await AddClipAsync(target);
        using HttpClient admin = CreateClient(await AddUserAsync("Kasa", Role.Admin));

        using HttpResponseMessage response = await admin.PostAsJsonAsync(BanUrl(target), new BanRequest(true, false));
        using IServiceScope scope = _factory.Services.CreateScope();
        TowerDbContext db = scope.ServiceProvider.GetRequiredService<TowerDbContext>();

        using (Assert.EnterMultipleScope())
        {
            Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.NoContent));
            Assert.That(await db.NewsComments.Select(comment => comment.Id).ToListAsync(), Is.EqualTo(new[] { othersComment }));
            Assert.That(await db.GuideComments.CountAsync(), Is.Zero);
            Assert.That(await db.BuildComments.CountAsync(), Is.Zero);
            Assert.That(await db.GuideRatings.CountAsync(), Is.Zero);
            Assert.That(await db.BuildRatings.CountAsync(), Is.EqualTo(1));
            Assert.That(await db.ClipRatings.Select(rating => rating.UserId).ToListAsync(), Is.EqualTo(new[] { mira.Id }));
            Assert.That(await db.Guides.CountAsync(row => row.AuthorId == target.Id), Is.EqualTo(1));
            Assert.That(await db.Clips.CountAsync(row => row.SubmitterId == target.Id), Is.EqualTo(1));
        }
    }

    [Test]
    public async Task Ban_DeletesTheirGuidesBuildsAndClips_EvenOnceRead_AndKeepsTheirCommentsElsewhere_WhenAsked()
    {
        User target = await AddUserAsync("Ravah");
        User other = await AddUserAsync("Vaton");
        int guide = await AddGuideAsync(target);
        int build = await AddBuildAsync(target);
        await AddClipAsync(target);
        int othersGuide = await AddGuideAsync(other);
        int othersClip = await AddClipAsync(other);
        await AddCommentAsync(CommentTarget.Guides, othersGuide, target);
        using HttpClient admin = CreateClient(await AddUserAsync("Kasa", Role.Admin));
        using IServiceScope scope = _factory.Services.CreateScope();
        TowerDbContext db = scope.ServiceProvider.GetRequiredService<TowerDbContext>();
        string guideSlug = await db.Guides.Where(row => row.Id == guide).Select(row => row.Slug).SingleAsync();
        string buildSlug = await db.Builds.Where(row => row.Id == build).Select(row => row.Slug).SingleAsync();
        // Reading them first leaves them in the caches.
        using HttpResponseMessage guideBefore = await admin.GetAsync($"/api/guides/{guideSlug}");
        using HttpResponseMessage buildBefore = await admin.GetAsync($"/api/builds/{buildSlug}");

        using HttpResponseMessage response = await admin.PostAsJsonAsync(BanUrl(target), new BanRequest(false, true));
        using HttpResponseMessage guideAfter = await admin.GetAsync($"/api/guides/{guideSlug}");
        using HttpResponseMessage buildAfter = await admin.GetAsync($"/api/builds/{buildSlug}");

        using (Assert.EnterMultipleScope())
        {
            Assert.That((guideBefore.StatusCode, buildBefore.StatusCode), Is.EqualTo((HttpStatusCode.OK, HttpStatusCode.OK)));
            Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.NoContent));
            Assert.That((guideAfter.StatusCode, buildAfter.StatusCode), Is.EqualTo((HttpStatusCode.NotFound, HttpStatusCode.NotFound)));
            Assert.That(await db.Guides.Select(row => row.Id).ToListAsync(), Is.EqualTo(new[] { othersGuide }));
            Assert.That(await db.Clips.Select(row => row.Id).ToListAsync(), Is.EqualTo(new[] { othersClip }));
            Assert.That(await db.GuideComments.CountAsync(), Is.EqualTo(1));
        }
    }

    [Test]
    public async Task Ban_StillDeletesWhatIsAsked_ForAUserAlreadyBanned()
    {
        User target = await AddUserAsync("Ravah", isBanned: true);
        await AddGuideAsync(target);
        using HttpClient admin = CreateClient(await AddUserAsync("Kasa", Role.Admin));

        using HttpResponseMessage response = await admin.PostAsJsonAsync(BanUrl(target), new BanRequest(false, true));
        using IServiceScope scope = _factory.Services.CreateScope();
        TowerDbContext db = scope.ServiceProvider.GetRequiredService<TowerDbContext>();

        using (Assert.EnterMultipleScope())
        {
            Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.NoContent));
            Assert.That(await db.Guides.CountAsync(), Is.Zero);
        }
    }

    [TestCase(Role.User, false)]
    [TestCase(Role.Creator, false)]
    [TestCase(Role.Admin, true)]
    public async Task Ban_Returns404_AndBansNoOne_ForAnyoneButAnAdminInGoodStanding(Role role, bool isBanned)
    {
        User target = await AddUserAsync("Ravah");
        int guide = await AddGuideAsync(target);
        using HttpClient client = CreateClient(await AddUserAsync("Kasa", role, isBanned));

        using HttpResponseMessage response = await client.PostAsJsonAsync(BanUrl(target), new BanRequest(true, true));
        using IServiceScope scope = _factory.Services.CreateScope();
        TowerDbContext db = scope.ServiceProvider.GetRequiredService<TowerDbContext>();

        using (Assert.EnterMultipleScope())
        {
            Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.NotFound));
            Assert.That(await db.Users.Where(user => user.Id == target.Id).Select(user => user.IsBanned).SingleAsync(), Is.False);
            Assert.That(await db.Guides.AnyAsync(row => row.Id == guide), Is.True);
        }
    }

    [Test]
    public async Task Ban_Returns404_AndDeletesNothing_ForAnAdmin_TheAdminThemselves_TowerHubsOwnAccounts_OrNoSuchUser()
    {
        User otherAdmin = await AddUserAsync("Vaton", Role.Admin);
        await AddGuideAsync(otherAdmin);
        User admin = await AddUserAsync("Kasa", Role.Admin);
        using HttpClient client = CreateClient(admin);
        int official = await GetOfficialIdAsync();

        using HttpResponseMessage byAdmin = await client.PostAsJsonAsync(BanUrl(otherAdmin), new BanRequest(true, true));
        using HttpResponseMessage bySelf = await client.PostAsJsonAsync(BanUrl(admin), new BanRequest(true, true));
        using HttpResponseMessage byOfficial = await client.PostAsJsonAsync($"/api/users/{official}/ban", new BanRequest(true, true));
        using HttpResponseMessage byUnknown = await client.PostAsJsonAsync("/api/users/999999/ban", new BanRequest(true, true));
        using IServiceScope scope = _factory.Services.CreateScope();
        TowerDbContext db = scope.ServiceProvider.GetRequiredService<TowerDbContext>();

        using (Assert.EnterMultipleScope())
        {
            Assert.That(
                new[] { byAdmin.StatusCode, bySelf.StatusCode, byOfficial.StatusCode, byUnknown.StatusCode },
                Is.All.EqualTo(HttpStatusCode.NotFound));
            Assert.That(await db.Users.AnyAsync(user => user.IsBanned), Is.False);
            Assert.That(await db.Guides.CountAsync(), Is.EqualTo(1));
        }
    }

    [Test]
    public async Task Ban_Returns401_WhenNoOneIsSignedIn()
    {
        User target = await AddUserAsync("Ravah");
        using HttpClient client = CreateClient();

        using HttpResponseMessage response = await client.PostAsJsonAsync(BanUrl(target), new BanRequest(false, false));

        Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.Unauthorized));
    }

    [Test]
    public async Task GetUser_SaysOnlyAnAdminInGoodStandingCanBan_AndOnlyAUserNotYetBanned_WhoIsntAnAdmin()
    {
        User user = await AddUserAsync("Ravah");
        User banned = await AddUserAsync("Vaton", isBanned: true);
        User otherAdmin = await AddUserAsync("Mira", Role.Admin);
        int official = await GetOfficialIdAsync();
        using HttpClient admin = CreateClient(await AddUserAsync("Kasa", Role.Admin));
        using HttpClient bannedAdmin = CreateClient(await AddUserAsync("Oren", Role.Admin, isBanned: true));
        using HttpClient creator = CreateClient(await AddUserAsync("Tali", Role.Creator));
        using HttpClient signedOut = CreateClient();

        using (Assert.EnterMultipleScope())
        {
            Assert.That(await CanBanAsync(admin, user.Id), Is.True);
            Assert.That(await CanBanAsync(admin, banned.Id), Is.False);
            Assert.That(await CanBanAsync(admin, otherAdmin.Id), Is.False);
            Assert.That(await CanBanAsync(admin, official), Is.False);
            Assert.That(await CanBanAsync(bannedAdmin, user.Id), Is.False);
            Assert.That(await CanBanAsync(creator, user.Id), Is.False);
            Assert.That(await CanBanAsync(signedOut, user.Id), Is.False);
        }
    }

    [Test]
    public async Task GetUser_TellsAnyoneWhetherTheUserIsBanned()
    {
        User banned = await AddUserAsync("Ravah", isBanned: true);
        User unbanned = await AddUserAsync("Vaton");
        using HttpClient admin = CreateClient(await AddUserAsync("Kasa", Role.Admin));
        using HttpClient signedOut = CreateClient();

        using (Assert.EnterMultipleScope())
        {
            Assert.That(await IsBannedAsync(admin, banned.Id), Is.True);
            Assert.That(await IsBannedAsync(signedOut, banned.Id), Is.True);
            Assert.That(await IsBannedAsync(signedOut, unbanned.Id), Is.False);
        }
    }

    private static string BanUrl(User user)
    {
        return $"/api/users/{user.Id}/ban";
    }

    private static async Task<bool?> CanBanAsync(HttpClient client, int id)
    {
        UserProfile? profile = await client.GetFromJsonAsync<UserProfile>($"/api/users/{id}", Json);
        return profile?.CanBan;
    }

    private static async Task<bool?> IsBannedAsync(HttpClient client, int id)
    {
        UserProfile? profile = await client.GetFromJsonAsync<UserProfile>($"/api/users/{id}", Json);
        return profile?.IsBanned;
    }

    private async Task<int> GetOfficialIdAsync()
    {
        using IServiceScope scope = _factory.Services.CreateScope();
        TowerDbContext db = scope.ServiceProvider.GetRequiredService<TowerDbContext>();
        return await db.Users.Where(user => user.DiscordId == 1).Select(user => user.Id).SingleAsync();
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

    // The rows below are saved straight to the database.
    private async Task<int> AddArticleAsync(User author)
    {
        using IServiceScope scope = _factory.Services.CreateScope();
        TowerDbContext db = scope.ServiceProvider.GetRequiredService<TowerDbContext>();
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
        return article.Id;
    }

    private async Task<int> AddGuideAsync(User author)
    {
        using IServiceScope scope = _factory.Services.CreateScope();
        TowerDbContext db = scope.ServiceProvider.GetRequiredService<TowerDbContext>();
        Guide guide = new Guide { Slug = Guid.NewGuid().ToString(), AuthorId = author.Id, Title = "Guide", Summary = "Summary", Body = "Body", PublishedAt = Morning };
        db.Guides.Add(guide);
        await db.SaveChangesAsync();
        return guide.Id;
    }

    private async Task<int> AddBuildAsync(User author)
    {
        using IServiceScope scope = _factory.Services.CreateScope();
        TowerDbContext db = scope.ServiceProvider.GetRequiredService<TowerDbContext>();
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
        return build.Id;
    }

    private async Task<int> AddCommentAsync(CommentTarget target, int targetId, User author, int? parentId = null)
    {
        using IServiceScope scope = _factory.Services.CreateScope();
        TowerDbContext db = scope.ServiceProvider.GetRequiredService<TowerDbContext>();
        Comment comment = target switch
        {
            CommentTarget.News => new NewsComment { NewsArticleId = targetId, Body = "Comment" },
            CommentTarget.Guides => new GuideComment { GuideId = targetId, Body = "Comment" },
            _ => new BuildComment { BuildId = targetId, Body = "Comment" },
        };
        comment.AuthorId = author.Id;
        comment.ParentId = parentId;
        comment.PublishedAt = Morning;
        db.Add(comment);
        await db.SaveChangesAsync();
        return comment.Id;
    }

    private async Task AddRatingAsync(RatingTarget target, int targetId, User user)
    {
        using IServiceScope scope = _factory.Services.CreateScope();
        TowerDbContext db = scope.ServiceProvider.GetRequiredService<TowerDbContext>();
        Rating rating = target == RatingTarget.Guides
            ? new GuideRating { GuideId = targetId }
            : new BuildRating { BuildId = targetId };
        rating.UserId = user.Id;
        rating.Value = 4;
        rating.RatedAt = Morning;
        db.Add(rating);
        await db.SaveChangesAsync();
    }

    private async Task<int> AddClipAsync(User submitter)
    {
        using IServiceScope scope = _factory.Services.CreateScope();
        TowerDbContext db = scope.ServiceProvider.GetRequiredService<TowerDbContext>();
        Clip clip = new Clip
        {
            SubmitterId = submitter.Id,
            Title = "Locked In",
            Platform = ClipPlatform.Twitch,
            VideoId = Guid.NewGuid().ToString("N"),
            Week = ClipWeek.Before(ClipWeek.Current(_factory.Clock.GetUtcNow())),
        };
        db.Clips.Add(clip);
        await db.SaveChangesAsync();
        return clip.Id;
    }

    private async Task AddClipRatingAsync(int clipId, User user)
    {
        using IServiceScope scope = _factory.Services.CreateScope();
        TowerDbContext db = scope.ServiceProvider.GetRequiredService<TowerDbContext>();
        db.ClipRatings.Add(new ClipRating { ClipId = clipId, UserId = user.Id, IsLiked = true, RatedAt = Morning });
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
