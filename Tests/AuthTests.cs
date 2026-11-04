using System.Net;
using System.Net.Http.Json;
using System.Security.Claims;
using System.Text.Json;
using System.Text.Json.Serialization;
using AspNet.Security.OpenId;
using AspNet.Security.OpenId.Steam;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.WebUtilities;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Options;
using Microsoft.Extensions.Primitives;
using Tower.Server.Enums;
using Tower.Server.Models.Entities;
using Tower.Server.Models.Responses;
using Tower.Server.Utilities;
using Tower.Server.Utilities.Auth;

namespace Tower.Server.Tests;

public class AuthTests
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

    // Signing in saves the user through its own connection, so these tests commit their rows.
    [TearDown]
    public async Task ResetAsync()
    {
        await _factory.ResetAsync();
    }

    [Test]
    public async Task LoginWithSteam_SendsTheBrowserToSteam_ToComeBackOverTheSchemeTheProxyReceived()
    {
        using HttpClient client = CreateClient();
        using HttpRequestMessage request = new HttpRequestMessage(HttpMethod.Get, "/api/auth/steam/login?returnUrl=/eternals");
        request.Headers.Add("X-Forwarded-Proto", "https");

        using HttpResponseMessage response = await client.SendAsync(request);
        Uri location = response.Headers.Location!;
        Dictionary<string, StringValues> query = QueryHelpers.ParseQuery(location.Query);

        using (Assert.EnterMultipleScope())
        {
            Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.Redirect));
            Assert.That(location.GetLeftPart(UriPartial.Path), Is.EqualTo(TowerApiFactory.SteamLoginEndpoint));
            Assert.That(query["openid.return_to"].ToString(), Does.StartWith("https://localhost/api/auth/steam/callback"));
        }
    }

    [TestCase("/eternals/ravah?tab=lore", "/eternals/ravah?tab=lore")]
    [TestCase("https://example.com/", "/")]
    [TestCase("//example.com/", "/")]
    [TestCase("", "/")]
    public async Task LoginWithSteam_ReturnsOnlyToAPathOnThisSite(string returnUrl, string expected)
    {
        AuthenticationProperties? properties = await SignInPropertiesAsync(returnUrl);

        Assert.That(properties?.RedirectUri, Is.EqualTo(expected));
    }

    [Test]
    public async Task LoginWithSteam_KeepsTheCookieWhenTheBrowserCloses()
    {
        AuthenticationProperties? properties = await SignInPropertiesAsync("/");

        Assert.That(properties?.IsPersistent, Is.True);
    }

    [Test]
    public async Task GetCurrent_Returns401_WhenNoOneIsSignedIn()
    {
        using HttpClient client = CreateClient();

        using HttpResponseMessage response = await client.GetAsync("/api/users/me");

        Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.Unauthorized));
    }

    [Test]
    public async Task GetCurrent_ReturnsTheUserWhoSignedInThroughSteam_WithNoUsernameYet()
    {
        ClaimsPrincipal principal = await SignInThroughSteamAsync();
        using HttpClient client = CreateClient(CookieFor(principal));

        CurrentUser? user = await client.GetFromJsonAsync<CurrentUser>("/api/users/me", Json);

        using (Assert.EnterMultipleScope())
        {
            Assert.That(principal.Claims.Select(claim => claim.Type), Is.EqualTo(new[] { ClaimTypes.NameIdentifier }));
            Assert.That(user?.Id.ToString(), Is.EqualTo(principal.FindFirstValue(ClaimTypes.NameIdentifier)));
            Assert.That(user?.Username, Is.Null);
            Assert.That(user?.AvatarUrl, Is.EqualTo("https://avatars.steamstatic.com/ravah_full.jpg"));
            Assert.That(user?.Role, Is.EqualTo(Role.User));
        }
    }

    [Test]
    public async Task SignIn_SendsAUserWithNoUsernameToTheirProfile()
    {
        OpenIdAuthenticatedContext context = await HandOverFromSteamAsync("/eternals/ravah");

        Assert.That(context.Ticket.Properties.RedirectUri, Is.EqualTo("/profile"));
    }

    [Test]
    public async Task SignIn_SendsAUserWithAUsernameBackWhereTheyWere()
    {
        ClaimsPrincipal principal = await SignInThroughSteamAsync();
        using (HttpClient client = CreateClient(CookieFor(principal)))
        {
            using HttpResponseMessage saved = await client.PutAsJsonAsync("/api/users/me/username", new { username = "Ravah_04" });
        }

        OpenIdAuthenticatedContext context = await HandOverFromSteamAsync("/eternals/ravah");

        Assert.That(context.Ticket.Properties.RedirectUri, Is.EqualTo("/eternals/ravah"));
    }

    [Test]
    public async Task SetUsername_ReturnsTheUserWithTheirUsername()
    {
        using HttpClient client = CreateClient(CookieFor(await SignInThroughSteamAsync()));

        using HttpResponseMessage response = await client.PutAsJsonAsync("/api/users/me/username", new { username = "Ravah_04" });
        CurrentUser? user = await response.Content.ReadFromJsonAsync<CurrentUser>(Json);
        CurrentUser? current = await client.GetFromJsonAsync<CurrentUser>("/api/users/me", Json);

        using (Assert.EnterMultipleScope())
        {
            Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.OK));
            Assert.That(user?.Username, Is.EqualTo("Ravah_04"));
            Assert.That(current?.Username, Is.EqualTo("Ravah_04"));
        }
    }

    [TestCase("ra")]
    [TestCase("TwentyOneCharactersXX")]
    [TestCase("Ravah Vaton")]
    [TestCase("Rávah")]
    [TestCase("")]
    public async Task SetUsername_Returns400_ForAUsernameThatBreaksTheRules(string username)
    {
        using HttpClient client = CreateClient(CookieFor(await SignInThroughSteamAsync()));

        using HttpResponseMessage response = await client.PutAsJsonAsync("/api/users/me/username", new { username });

        Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.BadRequest));
    }

    [Test]
    public async Task SetUsername_Returns409_WhenSomeoneHasTheUsername()
    {
        using (IServiceScope scope = _factory.Services.CreateScope())
        {
            TowerDbContext db = scope.ServiceProvider.GetRequiredService<TowerDbContext>();
            db.Users.Add(new User { SteamId = 76561198000000002, Username = "Ravah" });
            await db.SaveChangesAsync();
        }

        using HttpClient client = CreateClient(CookieFor(await SignInThroughSteamAsync()));
        using HttpResponseMessage response = await client.PutAsJsonAsync("/api/users/me/username", new { username = "RAVAH" });

        Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.Conflict));
    }

    [Test]
    public async Task SetUsername_Returns404_ForABannedUser()
    {
        ClaimsPrincipal principal = await SignInThroughSteamAsync();
        using HttpClient client = CreateClient(CookieFor(principal));
        using (IServiceScope scope = _factory.Services.CreateScope())
        {
            TowerDbContext db = scope.ServiceProvider.GetRequiredService<TowerDbContext>();
            await db.Users.Where(user => user.SteamId > 2).ExecuteUpdateAsync(set => set.SetProperty(user => user.IsBanned, true));
        }

        using HttpResponseMessage response = await client.PutAsJsonAsync("/api/users/me/username", new { username = "Ravah" });

        Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.NotFound));
    }

    [Test]
    public async Task SetUsername_Returns401_WhenTheAccountWasDeletedButTheCookieStillWorks()
    {
        using HttpClient client = CreateClient(CookieFor(await SignInThroughSteamAsync()));
        using (IServiceScope scope = _factory.Services.CreateScope())
        {
            TowerDbContext db = scope.ServiceProvider.GetRequiredService<TowerDbContext>();
            await db.Users.Where(user => user.SteamId > 2).ExecuteDeleteAsync();
        }

        using HttpResponseMessage response = await client.PutAsJsonAsync("/api/users/me/username", new { username = "Ravah" });

        Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.Unauthorized));
    }

    [Test]
    public async Task SetUsername_Returns403_OnceTheUsernameIsSet()
    {
        using HttpClient client = CreateClient(CookieFor(await SignInThroughSteamAsync()));
        await client.PutAsJsonAsync("/api/users/me/username", new { username = "Ravah" });

        using HttpResponseMessage response = await client.PutAsJsonAsync("/api/users/me/username", new { username = "Vaton" });
        CurrentUser? current = await client.GetFromJsonAsync<CurrentUser>("/api/users/me", Json);

        using (Assert.EnterMultipleScope())
        {
            Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.Forbidden));
            Assert.That(current?.Username, Is.EqualTo("Ravah"));
        }
    }

    [Test]
    public async Task GetUser_ShowsAnyoneTheUsersUsernameAndAvatar()
    {
        int id = await AddUserAsync("Ravah");
        using HttpClient client = CreateClient();

        UserProfile? profile = await client.GetFromJsonAsync<UserProfile>($"/api/users/{id}", Json);

        Assert.That(profile, Is.EqualTo(new UserProfile(id, "Ravah", Role.User, "https://avatars.steamstatic.com/ravah_full.jpg", false, false)));
    }

    [Test]
    public async Task GetUser_Returns404_ForAUserWithNoUsername_OrNoSuchUser()
    {
        int id = await AddUserAsync(null);
        using HttpClient client = CreateClient();

        using HttpResponseMessage unnamed = await client.GetAsync($"/api/users/{id}");
        using HttpResponseMessage unknown = await client.GetAsync("/api/users/999999");

        using (Assert.EnterMultipleScope())
        {
            Assert.That(unnamed.StatusCode, Is.EqualTo(HttpStatusCode.NotFound));
            Assert.That(unknown.StatusCode, Is.EqualTo(HttpStatusCode.NotFound));
        }
    }

    [Test]
    public async Task SetUsername_Returns401_WhenNoOneIsSignedIn()
    {
        using HttpClient client = CreateClient();

        using HttpResponseMessage response = await client.PutAsJsonAsync("/api/users/me/username", new { username = "Ravah" });

        Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.Unauthorized));
    }

    [Test]
    public async Task GetCurrent_Returns401_WhenTheAccountWasDeletedAfterSigningIn()
    {
        ClaimsPrincipal principal = await SignInThroughSteamAsync();
        using (IServiceScope scope = _factory.Services.CreateScope())
        {
            await scope.ServiceProvider.GetRequiredService<TowerDbContext>().Users.Where(user => user.SteamId > 2).ExecuteDeleteAsync();
        }

        using HttpClient client = CreateClient(CookieFor(principal));
        using HttpResponseMessage response = await client.GetAsync("/api/users/me");

        Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.Unauthorized));
    }

    [Test]
    public async Task Logout_ExpiresTheSignInCookie()
    {
        using HttpClient client = CreateClient(CookieFor(await SignInThroughSteamAsync()));

        using HttpResponseMessage response = await client.PostAsync("/api/auth/logout", null);
        string cookie = response.Headers.GetValues("Set-Cookie").Single();

        using (Assert.EnterMultipleScope())
        {
            Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.NoContent));
            Assert.That(cookie, Does.StartWith("towerhub.auth=;"));
            Assert.That(cookie, Does.Contain("expires=Thu, 01 Jan 1970"));
        }
    }

    // A deploy starts a new container, which can only read the cookies made before it with keys from the database. A
    // second test host would prove nothing, as without the database ASP.NET keeps keys in a folder both hosts share.
    [Test]
    public async Task SignIn_KeepsTheCookiesKeysInTheDatabase_SoSessionsOutlastADeploy()
    {
        CookieFor(await SignInThroughSteamAsync());

        using IServiceScope scope = _factory.Services.CreateScope();
        bool hasKeys = await scope.ServiceProvider.GetRequiredService<TowerDbContext>().DataProtectionKeys.AnyAsync();

        Assert.That(hasKeys, Is.True);
    }

    // What the sign-in carries through Steam and back, read from the state in the address Steam returns to.
    private async Task<AuthenticationProperties?> SignInPropertiesAsync(string returnUrl)
    {
        using HttpClient client = CreateClient();
        using HttpResponseMessage response = await client.GetAsync($"/api/auth/steam/login?returnUrl={Uri.EscapeDataString(returnUrl)}");
        Uri returnTo = new Uri(QueryHelpers.ParseQuery(response.Headers.Location!.Query)["openid.return_to"].ToString());
        string state = QueryHelpers.ParseQuery(returnTo.Query)["state"].ToString();
        SteamAuthenticationOptions steam = _factory.Services.GetRequiredService<IOptionsMonitor<SteamAuthenticationOptions>>()
            .Get(SteamAuthenticationDefaults.AuthenticationScheme);
        return steam.StateDataFormat?.Unprotect(state);
    }

    // Saved straight to the database, as someone who signed in before.
    private async Task<int> AddUserAsync(string? username)
    {
        using IServiceScope scope = _factory.Services.CreateScope();
        TowerDbContext db = scope.ServiceProvider.GetRequiredService<TowerDbContext>();
        User user = new User { SteamId = 76561198000000001, Username = username, AvatarUrl = "https://avatars.steamstatic.com/ravah_full.jpg" };
        db.Users.Add(user);
        await db.SaveChangesAsync();
        return user.Id;
    }

    // Steam's side of the sign-in can't run in a test, so this starts where Steam's handler hands over to ours.
    private async Task<ClaimsPrincipal> SignInThroughSteamAsync()
    {
        return (await HandOverFromSteamAsync("/")).Ticket.Principal;
    }

    private async Task<OpenIdAuthenticatedContext> HandOverFromSteamAsync(string redirectUri)
    {
        using IServiceScope scope = _factory.Services.CreateScope();
        using JsonDocument summaries = SteamProfileTests.Summaries("https://avatars.steamstatic.com/ravah_full.jpg");
        ClaimsIdentity steamIdentity = new ClaimsIdentity(
            [new Claim(ClaimTypes.NameIdentifier, SteamProfileTests.Identifier), new Claim(ClaimTypes.Name, "Ravah")],
            SteamAuthenticationDefaults.AuthenticationScheme);
        OpenIdAuthenticatedContext context = new OpenIdAuthenticatedContext(
            new DefaultHttpContext { RequestServices = scope.ServiceProvider },
            new AuthenticationScheme(SteamAuthenticationDefaults.AuthenticationScheme, null, typeof(SteamAuthenticationHandler)),
            new SteamAuthenticationOptions(),
            new AuthenticationTicket(
                new ClaimsPrincipal(steamIdentity),
                new AuthenticationProperties { RedirectUri = redirectUri },
                SteamAuthenticationDefaults.AuthenticationScheme))
        {
            UserPayload = summaries,
        };

        await SteamSignIn.OnAuthenticatedAsync(context);

        return context;
    }

    // The cookie the app would set for this principal.
    private string CookieFor(ClaimsPrincipal principal)
    {
        CookieAuthenticationOptions options = _factory.Services.GetRequiredService<IOptionsMonitor<CookieAuthenticationOptions>>()
            .Get(CookieAuthenticationDefaults.AuthenticationScheme);
        AuthenticationTicket ticket = new AuthenticationTicket(principal, CookieAuthenticationDefaults.AuthenticationScheme);
        return $"{options.Cookie.Name}={options.TicketDataFormat.Protect(ticket)}";
    }

    private HttpClient CreateClient(string? cookie = null)
    {
        HttpClient client = _factory.CreateClient(new WebApplicationFactoryClientOptions { AllowAutoRedirect = false, HandleCookies = false });
        if (cookie is not null)
        {
            client.DefaultRequestHeaders.Add("Cookie", cookie);
        }

        return client;
    }
}
