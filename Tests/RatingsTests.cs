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

public class RatingsTests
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

    // The API reads and writes through its own connection, so these tests commit their rows. Deleting a target deletes its ratings.
    [TearDown]
    public async Task DeleteTargetsAndUsersAsync()
    {
        using IServiceScope scope = _factory.Services.CreateScope();
        TowerDbContext db = scope.ServiceProvider.GetRequiredService<TowerDbContext>();
        await db.Guides.ExecuteDeleteAsync();
        await db.Builds.ExecuteDeleteAsync();
        // TowerHub's own accounts come from the migrations, so they stay.
        await db.Users.Where(user => user.SteamId > 2).ExecuteDeleteAsync();
        _factory.Services.GetRequiredService<GuideCache>().Invalidate();
        _factory.Services.GetRequiredService<BuildCache>().Invalidate();
    }

    [TestCase(RatingTarget.Guides)]
    [TestCase(RatingTarget.Builds)]
    public async Task Get_ReportsNoRatings_ForAnUnratedTarget(RatingTarget target)
    {
        int targetId = await AddTargetAsync(target, await AddUserAsync("Ravah"));
        using HttpClient client = CreateClient();

        RatingSummary? summary = await client.GetFromJsonAsync<RatingSummary>(Url(target, targetId), Json);

        Assert.That(summary, Is.EqualTo(new RatingSummary(null, 0, null, false)));
    }

    [TestCase(RatingTarget.Guides)]
    [TestCase(RatingTarget.Builds)]
    public async Task Put_RatesTheTarget_AndReportsTheAverageCountAndTheUsersOwnRating(RatingTarget target)
    {
        int targetId = await AddTargetAsync(target, await AddUserAsync("Ravah"));
        using HttpClient first = CreateClient(await AddUserAsync("Vaton"));
        using HttpClient second = CreateClient(await AddUserAsync("Kasa"));

        using HttpResponseMessage response = await first.PutAsJsonAsync(Url(target, targetId), new { value = 5 });
        using HttpResponseMessage secondResponse = await second.PutAsJsonAsync(Url(target, targetId), new { value = 2 });
        RatingSummary? forFirst = await response.Content.ReadFromJsonAsync<RatingSummary>(Json);
        RatingSummary? forSecond = await secondResponse.Content.ReadFromJsonAsync<RatingSummary>(Json);
        RatingSummary? signedOut = await CreateClient().GetFromJsonAsync<RatingSummary>(Url(target, targetId), Json);

        using (Assert.EnterMultipleScope())
        {
            Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.OK));
            Assert.That(forFirst, Is.EqualTo(new RatingSummary(5, 1, 5, true)));
            Assert.That(forSecond, Is.EqualTo(new RatingSummary(3.5, 2, 2, true)));
            Assert.That(signedOut, Is.EqualTo(new RatingSummary(3.5, 2, null, false)));
        }
    }

    [Test]
    public async Task Put_ReplacesTheUsersEarlierRating_AndMovesItsDateForward()
    {
        int guide = await AddTargetAsync(RatingTarget.Guides, await AddUserAsync("Ravah"));
        User rater = await AddUserAsync("Vaton");
        using HttpClient client = CreateClient(rater);
        using HttpResponseMessage first = await client.PutAsJsonAsync(Url(RatingTarget.Guides, guide), new { value = 1 });
        _factory.Clock.Advance(TimeSpan.FromHours(1));

        using HttpResponseMessage second = await client.PutAsJsonAsync(Url(RatingTarget.Guides, guide), new { value = 4 });
        RatingSummary? summary = await second.Content.ReadFromJsonAsync<RatingSummary>(Json);
        using IServiceScope scope = _factory.Services.CreateScope();
        TowerDbContext db = scope.ServiceProvider.GetRequiredService<TowerDbContext>();
        GuideRating stored = await db.GuideRatings.AsNoTracking().SingleAsync();

        using (Assert.EnterMultipleScope())
        {
            Assert.That(summary, Is.EqualTo(new RatingSummary(4, 1, 4, true)));
            Assert.That(stored.RatedAt, Is.EqualTo(_factory.Clock.GetUtcNow()).Within(TimeSpan.FromMinutes(1)));
        }
    }

    [TestCase(0)]
    [TestCase(6)]
    [TestCase(-1)]
    public async Task Put_Returns400_ForARatingOutsideOneToFive(int value)
    {
        int guide = await AddTargetAsync(RatingTarget.Guides, await AddUserAsync("Ravah"));
        using HttpClient client = CreateClient(await AddUserAsync("Vaton"));

        using HttpResponseMessage response = await client.PutAsJsonAsync(Url(RatingTarget.Guides, guide), new { value });

        Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.BadRequest));
    }

    [Test]
    public async Task Put_Returns400_WhenTheRatingIsMissing()
    {
        int guide = await AddTargetAsync(RatingTarget.Guides, await AddUserAsync("Ravah"));
        using HttpClient client = CreateClient(await AddUserAsync("Vaton"));

        using HttpResponseMessage response = await client.PutAsJsonAsync(Url(RatingTarget.Guides, guide), new { });

        Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.BadRequest));
    }

    [Test]
    public async Task Put_Returns401_WhenNoOneIsSignedIn()
    {
        int guide = await AddTargetAsync(RatingTarget.Guides, await AddUserAsync("Ravah"));
        using HttpClient client = CreateClient();

        using HttpResponseMessage response = await client.PutAsJsonAsync(Url(RatingTarget.Guides, guide), new { value = 3 });

        Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.Unauthorized));
    }

    [Test]
    public async Task Put_Returns404_ForABannedUser()
    {
        int guide = await AddTargetAsync(RatingTarget.Guides, await AddUserAsync("Ravah"));
        using HttpClient client = CreateClient(await AddUserAsync("Vaton", isBanned: true));

        using HttpResponseMessage response = await client.PutAsJsonAsync(Url(RatingTarget.Guides, guide), new { value = 3 });

        Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.NotFound));
    }

    [TestCase(RatingTarget.Guides)]
    [TestCase(RatingTarget.Builds)]
    public async Task Put_Returns404_ForTheAuthorsOwnWork(RatingTarget target)
    {
        User author = await AddUserAsync("Ravah");
        int targetId = await AddTargetAsync(target, author);
        using HttpClient client = CreateClient(author);

        using HttpResponseMessage response = await client.PutAsJsonAsync(Url(target, targetId), new { value = 5 });
        RatingSummary? summary = await client.GetFromJsonAsync<RatingSummary>(Url(target, targetId), Json);

        using (Assert.EnterMultipleScope())
        {
            Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.NotFound));
            Assert.That(summary?.CanRate, Is.False);
        }
    }

    [Test]
    public async Task Put_LetsAUserWithNoUsernameRate()
    {
        int guide = await AddTargetAsync(RatingTarget.Guides, await AddUserAsync("Ravah"));
        using HttpClient client = CreateClient(await AddUserAsync(null));

        using HttpResponseMessage response = await client.PutAsJsonAsync(Url(RatingTarget.Guides, guide), new { value = 3 });

        Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.OK));
    }

    [TestCase(RatingTarget.Guides)]
    [TestCase(RatingTarget.Builds)]
    public async Task GetAndPut_Return404_ForAnUnknownTarget(RatingTarget target)
    {
        using HttpClient client = CreateClient(await AddUserAsync("Vaton"));

        using HttpResponseMessage get = await client.GetAsync(Url(target, 999999));
        using HttpResponseMessage put = await client.PutAsJsonAsync(Url(target, 999999), new { value = 3 });

        using (Assert.EnterMultipleScope())
        {
            Assert.That(get.StatusCode, Is.EqualTo(HttpStatusCode.NotFound));
            Assert.That(put.StatusCode, Is.EqualTo(HttpStatusCode.NotFound));
        }
    }

    [Test]
    public async Task Get_Returns400_ForAnUnknownKindOfTarget()
    {
        using HttpClient client = CreateClient();

        using HttpResponseMessage response = await client.GetAsync("/api/ratings/news/1");

        Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.BadRequest));
    }

    [Test]
    public async Task DeletingAGuide_DeletesItsRatings()
    {
        int guide = await AddTargetAsync(RatingTarget.Guides, await AddUserAsync("Ravah"));
        using HttpClient client = CreateClient(await AddUserAsync("Vaton"));
        using HttpResponseMessage rated = await client.PutAsJsonAsync(Url(RatingTarget.Guides, guide), new { value = 3 });
        using IServiceScope scope = _factory.Services.CreateScope();
        TowerDbContext db = scope.ServiceProvider.GetRequiredService<TowerDbContext>();

        await db.Guides.Where(candidate => candidate.Id == guide).ExecuteDeleteAsync();

        Assert.That(await db.GuideRatings.CountAsync(), Is.Zero);
    }

    private static string Url(RatingTarget target, int targetId)
    {
        return $"/api/ratings/{target.ToString().ToLowerInvariant()}/{targetId}";
    }

    private async Task<User> AddUserAsync(string? username, Role role = Role.User, bool isBanned = false)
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

    // Saved straight to the database.
    private async Task<int> AddTargetAsync(RatingTarget target, User author)
    {
        using IServiceScope scope = _factory.Services.CreateScope();
        TowerDbContext db = scope.ServiceProvider.GetRequiredService<TowerDbContext>();
        if (target == RatingTarget.Guides)
        {
            Guide guide = new Guide { Slug = Guid.NewGuid().ToString(), AuthorId = author.Id, Title = "Guide", Summary = "Summary", Body = "Body", PublishedAt = Morning };
            db.Guides.Add(guide);
            await db.SaveChangesAsync();
            return guide.Id;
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
        return build.Id;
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
