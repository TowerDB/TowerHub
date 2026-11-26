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
using Npgsql;
using Tower.Server.Enums;
using Tower.Server.Models.Entities;
using Tower.Server.Models.Responses;
using Tower.Server.Utilities;
using Tower.Server.Utilities.Auth;

namespace Tower.Server.Tests;

public class BadgesTests
{
    private const int AdminBadge = 1;
    private const int CreatorBadge = 2;
    private const int BonfireBadge = 3;
    private const int ClipWinnerBadge = 4;
    private const string BadgeUrl = "/api/users/me/badge";

    private static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web)
    {
        Converters = { new JsonStringEnumConverter(allowIntegerValues: false) },
    };

    private static readonly DateTimeOffset Morning = new(2026, 10, 1, 9, 0, 0, TimeSpan.Zero);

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

    // These tests commit their rows.
    [TearDown]
    public async Task ResetAsync()
    {
        await _factory.ResetAsync();
    }

    [Test]
    public async Task TheMigrationsAddTheBadges_UnderTheIdsTheyAreDrawnBy()
    {
        using IServiceScope scope = _factory.Services.CreateScope();
        TowerDbContext db = scope.ServiceProvider.GetRequiredService<TowerDbContext>();

        List<Badge> badges = await db.Badges.AsNoTracking().OrderBy(badge => badge.Id).ToListAsync();

        using (Assert.EnterMultipleScope())
        {
            Assert.That(badges.Select(badge => (badge.Id, badge.Name)), Is.EqualTo(new[] { (AdminBadge, "TowerHub Admin"), (CreatorBadge, "TowerHub Creator"), (BonfireBadge, "Bonfire Studios"), (ClipWinnerBadge, "Main Character") }));
            Assert.That(badges.Single(badge => badge.Id == BonfireBadge).Description, Is.EqualTo("This user is a developer"));
        }
    }

    [Test]
    public async Task GetCurrent_ListsTheBadgesTheUserHasEarned_InTheOrderOfTheirIds()
    {
        User user = await AddUserAsync("Ravah", role: Role.Creator);
        await EarnAsync(user, CreatorBadge, isDisplayed: true);
        await EarnAsync(user, BonfireBadge);
        await AddUserAsync("Vaton");
        using HttpClient client = CreateClient(user);

        CurrentUser? current = await client.GetFromJsonAsync<CurrentUser>("/api/users/me", Json);

        Assert.That(current?.Badges.Select(badge => badge.Id), Is.EqualTo(new[] { CreatorBadge, BonfireBadge }));
    }

    [Test]
    public async Task GetCurrent_ListsNoBadges_ForAUserWithNone()
    {
        using HttpClient client = CreateClient(await AddUserAsync("Ravah"));

        CurrentUser? current = await client.GetFromJsonAsync<CurrentUser>("/api/users/me", Json);

        Assert.That(current?.Badges, Is.Empty);
    }

    [Test]
    public async Task SetBadge_ShowsTheBadgeBesideTheUsername_OnTheirPageAndInTheCurrentUser()
    {
        User user = await AddUserAsync("Ravah");
        await EarnAsync(user, BonfireBadge);
        using HttpClient client = CreateClient(user);

        using HttpResponseMessage response = await client.PutAsJsonAsync(BadgeUrl, new { badgeId = BonfireBadge });
        CurrentUser? current = await response.Content.ReadFromJsonAsync<CurrentUser>(Json);
        UserProfile? profile = await client.GetFromJsonAsync<UserProfile>($"/api/users/{user.Id}", Json);
        BadgeSummary expected = new(BonfireBadge, "Bonfire Studios", "This user is a developer");

        using (Assert.EnterMultipleScope())
        {
            Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.OK));
            Assert.That(current?.Badge, Is.EqualTo(expected));
            Assert.That(profile?.Badge, Is.EqualTo(expected));
        }
    }

    [Test]
    public async Task SetBadge_ChangesTheBadge_AndNullShowsNone()
    {
        User user = await AddUserAsync("Ravah");
        await EarnAsync(user, CreatorBadge, isDisplayed: true);
        await EarnAsync(user, BonfireBadge);
        using HttpClient client = CreateClient(user);

        CurrentUser? changed = await (await client.PutAsJsonAsync(BadgeUrl, new { badgeId = BonfireBadge })).Content.ReadFromJsonAsync<CurrentUser>(Json);
        CurrentUser? cleared = await (await client.PutAsJsonAsync(BadgeUrl, new { badgeId = (int?)null })).Content.ReadFromJsonAsync<CurrentUser>(Json);

        using (Assert.EnterMultipleScope())
        {
            Assert.That(changed?.Badge?.Id, Is.EqualTo(BonfireBadge));
            Assert.That(cleared?.Badge, Is.Null);
        }
    }

    [Test]
    public async Task SetBadge_ShowsTheBadgeBesideTheirName_OnWhatTheyPublish()
    {
        User user = await AddUserAsync("Ravah");
        await EarnAsync(user, CreatorBadge, isDisplayed: true);
        string guide = await AddGuideAsync(user);
        using HttpClient client = CreateClient(user);

        GuideDetails? published = await client.GetFromJsonAsync<GuideDetails>($"/api/guides/{guide}", Json);

        Assert.That(published?.AuthorBadge?.Id, Is.EqualTo(CreatorBadge));
    }

    [TestCase(Role.Creator, CreatorBadge)]
    [TestCase(Role.Admin, AdminBadge)]
    public async Task GetCurrent_AddsAndShowsTheBadgeForTheirRole(Role role, int badgeId)
    {
        using HttpClient client = CreateClient(await AddUserAsync("Ravah", role: role));

        CurrentUser? first = await client.GetFromJsonAsync<CurrentUser>("/api/users/me", Json);
        CurrentUser? second = await client.GetFromJsonAsync<CurrentUser>("/api/users/me", Json);

        using (Assert.EnterMultipleScope())
        {
            Assert.That(first?.Badge?.Id, Is.EqualTo(badgeId));
            Assert.That(first?.Badges.Select(badge => badge.Id), Is.EqualTo(new[] { badgeId }));
            Assert.That(second?.Badges.Select(badge => badge.Id), Is.EqualTo(new[] { badgeId }));
        }
    }

    [Test]
    public async Task GetCurrent_KeepsShowingTheChosenBadge_WhenAddingARoleBadge()
    {
        User user = await AddUserAsync("Ravah", role: Role.Creator);
        await EarnAsync(user, BonfireBadge, isDisplayed: true);
        using HttpClient client = CreateClient(user);

        CurrentUser? current = await client.GetFromJsonAsync<CurrentUser>("/api/users/me", Json);

        using (Assert.EnterMultipleScope())
        {
            Assert.That(current?.Badge?.Id, Is.EqualTo(BonfireBadge));
            Assert.That(current?.Badges.Select(badge => badge.Id), Is.EqualTo(new[] { CreatorBadge, BonfireBadge }));
        }
    }

    [Test]
    public async Task GetCurrent_RemovesRoleBadges_FromAUserWithoutTheRole()
    {
        User user = await AddUserAsync("Ravah");
        await EarnAsync(user, AdminBadge, isDisplayed: true);
        await EarnAsync(user, CreatorBadge);
        await EarnAsync(user, BonfireBadge);
        using HttpClient client = CreateClient(user);

        CurrentUser? current = await client.GetFromJsonAsync<CurrentUser>("/api/users/me", Json);

        using (Assert.EnterMultipleScope())
        {
            Assert.That(current?.Badge, Is.Null);
            Assert.That(current?.Badges.Select(badge => badge.Id), Is.EqualTo(new[] { BonfireBadge }));
        }
    }

    [Test]
    public async Task GetCurrent_SwapsTheShownAdminBadge_ForAnAdminMadeACreator()
    {
        User user = await AddUserAsync("Ravah", role: Role.Creator);
        await EarnAsync(user, AdminBadge, isDisplayed: true);
        using HttpClient client = CreateClient(user);

        CurrentUser? current = await client.GetFromJsonAsync<CurrentUser>("/api/users/me", Json);

        using (Assert.EnterMultipleScope())
        {
            Assert.That(current?.Badge?.Id, Is.EqualTo(CreatorBadge));
            Assert.That(current?.Badges.Select(badge => badge.Id), Is.EqualTo(new[] { CreatorBadge }));
        }
    }

    [Test]
    public async Task GetCurrent_LetsAnAdminKeepACreatorBadge()
    {
        User user = await AddUserAsync("Ravah", role: Role.Admin);
        await EarnAsync(user, CreatorBadge, isDisplayed: true);
        using HttpClient client = CreateClient(user);

        CurrentUser? current = await client.GetFromJsonAsync<CurrentUser>("/api/users/me", Json);

        using (Assert.EnterMultipleScope())
        {
            Assert.That(current?.Badge?.Id, Is.EqualTo(CreatorBadge));
            Assert.That(current?.Badges.Select(badge => badge.Id), Is.EqualTo(new[] { AdminBadge, CreatorBadge }));
        }
    }

    [TestCase(AdminBadge)]
    [TestCase(999)]
    public async Task SetBadge_Returns404_ForABadgeTheUserHasNotEarned(int badgeId)
    {
        User user = await AddUserAsync("Ravah", role: Role.Creator);
        await EarnAsync(user, CreatorBadge, isDisplayed: true);
        using HttpClient client = CreateClient(user);

        using HttpResponseMessage response = await client.PutAsJsonAsync(BadgeUrl, new { badgeId });
        CurrentUser? current = await client.GetFromJsonAsync<CurrentUser>("/api/users/me", Json);

        using (Assert.EnterMultipleScope())
        {
            Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.NotFound));
            Assert.That(current?.Badge?.Id, Is.EqualTo(CreatorBadge));
        }
    }

    [Test]
    public async Task SetBadge_Returns404_ForABannedUser()
    {
        User user = await AddUserAsync("Ravah", isBanned: true);
        await EarnAsync(user, CreatorBadge);
        using HttpClient client = CreateClient(user);

        using HttpResponseMessage response = await client.PutAsJsonAsync(BadgeUrl, new { badgeId = CreatorBadge });

        Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.NotFound));
    }

    [Test]
    public async Task SetBadge_Returns401_WhenNoOneIsSignedIn()
    {
        using HttpClient client = CreateClient();

        using HttpResponseMessage response = await client.PutAsJsonAsync(BadgeUrl, new { badgeId = CreatorBadge });

        Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.Unauthorized));
    }

    [Test]
    public async Task TakingTheShownBadgeAway_ShowsNone()
    {
        User user = await AddUserAsync("Ravah");
        await EarnAsync(user, CreatorBadge, isDisplayed: true);

        using IServiceScope scope = _factory.Services.CreateScope();
        TowerDbContext db = scope.ServiceProvider.GetRequiredService<TowerDbContext>();
        await db.UserBadges.Where(earned => earned.UserId == user.Id).ExecuteDeleteAsync();
        int? shown = await db.Users.AsNoTracking().Where(row => row.Id == user.Id).Select(row => row.DisplayedBadgeId).SingleAsync();

        Assert.That(shown, Is.Null);
    }

    [Test]
    public async Task TheDatabase_RefusesToShowABadgeTheUserHasNotEarned()
    {
        User user = await AddUserAsync("Ravah");

        using IServiceScope scope = _factory.Services.CreateScope();
        TowerDbContext db = scope.ServiceProvider.GetRequiredService<TowerDbContext>();
        int badgeId = AdminBadge;

        Assert.That(async () => await db.Users.Where(row => row.Id == user.Id)
            .ExecuteUpdateAsync(set => set.SetProperty(row => row.DisplayedBadgeId, badgeId)), Throws.TypeOf<PostgresException>());
    }

    private async Task<User> AddUserAsync(string? username, bool isBanned = false, Role role = Role.User)
    {
        using IServiceScope scope = _factory.Services.CreateScope();
        TowerDbContext db = scope.ServiceProvider.GetRequiredService<TowerDbContext>();
        User user = new User
        {
            DiscordId = 76561198000000000 + await db.Users.CountAsync() + 1,
            Username = username,
            IsBanned = isBanned,
            UserRole = role,
        };
        db.Users.Add(user);
        await db.SaveChangesAsync();
        return user;
    }

    private async Task EarnAsync(User user, int badgeId, bool isDisplayed = false)
    {
        using IServiceScope scope = _factory.Services.CreateScope();
        TowerDbContext db = scope.ServiceProvider.GetRequiredService<TowerDbContext>();
        db.UserBadges.Add(new UserBadge { UserId = user.Id, BadgeId = badgeId });
        await db.SaveChangesAsync();
        if (isDisplayed)
        {
            await db.Users.Where(row => row.Id == user.Id).ExecuteUpdateAsync(set => set.SetProperty(row => row.DisplayedBadgeId, badgeId));
        }
    }

    private async Task<string> AddGuideAsync(User author)
    {
        using IServiceScope scope = _factory.Services.CreateScope();
        TowerDbContext db = scope.ServiceProvider.GetRequiredService<TowerDbContext>();
        Guide guide = new Guide
        {
            AuthorId = author.Id,
            Title = "Ravah 101",
            Summary = "Getting started.",
            Body = "### Opening\nUse the crown.",
            PublishedAt = Morning,
            Slug = "ravah-101",
            Template = "community-general",
        };
        db.Guides.Add(guide);
        await db.SaveChangesAsync();
        return guide.Slug;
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
