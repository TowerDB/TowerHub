using System.Net;
using System.Net.Http.Json;
using System.Security.Claims;
using System.Text.Json;
using System.Text.Json.Serialization;
using AspNet.Security.OAuth.Discord;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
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

namespace Tower.Server.Tests;

public class AuthTests
{
    // Reads enums by name, as the API sends them, and refuses numbers so a change back would fail the tests.
    private static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web)
    {
        Converters = { new JsonStringEnumConverter(allowIntegerValues: false) },
    };

    private const string AuthCookiePrefix = "towerhub.auth=";
    private const string HintCookiePrefix = "towerhub.signedin=";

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
    public async Task LoginWithDiscord_SendsTheBrowserToDiscord_ToComeBackOverTheSchemeTheProxyReceived()
    {
        using HttpClient client = CreateClient();
        using HttpRequestMessage request = new HttpRequestMessage(HttpMethod.Get, "/api/auth/discord/login?returnUrl=/eternals");
        request.Headers.Add("X-Forwarded-Proto", "https");

        using HttpResponseMessage response = await client.SendAsync(request);
        Uri location = response.Headers.Location!;
        Dictionary<string, StringValues> query = QueryHelpers.ParseQuery(location.Query);

        using (Assert.EnterMultipleScope())
        {
            Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.Redirect));
            Assert.That(location.GetLeftPart(UriPartial.Path), Is.EqualTo(DiscordAuthenticationDefaults.AuthorizationEndpoint));
            Assert.That(query["redirect_uri"].ToString(), Is.EqualTo("https://localhost/api/auth/discord/callback"));
            // Only who they are: no email, no servers.
            Assert.That(query["scope"].ToString(), Is.EqualTo("identify"));
            Assert.That(query["prompt"].ToString(), Is.EqualTo("none"));
        }
    }

    [TestCase("/eternals/ravah?tab=lore", "/eternals/ravah?tab=lore")]
    [TestCase("https://example.com/", "/")]
    [TestCase("//example.com/", "/")]
    [TestCase("", "/")]
    public async Task LoginWithDiscord_ReturnsOnlyToAPathOnThisSite(string returnUrl, string expected)
    {
        AuthenticationProperties? properties = await SignInPropertiesAsync(returnUrl);

        Assert.That(properties?.RedirectUri, Is.EqualTo(expected));
    }

    [Test]
    public async Task LoginWithDiscord_KeepsTheCookieWhenTheBrowserCloses()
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
    public async Task GetCurrent_ReturnsTheUserWhoSignedInThroughDiscord_WithNoUsernameYet()
    {
        string cookie = await SignInThroughDiscordAsync();
        ClaimsPrincipal principal = PrincipalOf(cookie);
        using HttpClient client = CreateClient(cookie);

        CurrentUser? user = await client.GetFromJsonAsync<CurrentUser>("/api/users/me", Json);

        using (Assert.EnterMultipleScope())
        {
            Assert.That(principal.Claims.Select(claim => claim.Type), Is.EqualTo(new[] { ClaimTypes.NameIdentifier }));
            Assert.That(user?.Id.ToString(), Is.EqualTo(principal.FindFirstValue(ClaimTypes.NameIdentifier)));
            Assert.That(user?.Username, Is.Null);
            Assert.That(user?.AvatarUrl, Is.EqualTo(FakeDiscord.RavahAvatarUrl));
            Assert.That(user?.Role, Is.EqualTo(Role.User));
        }
    }

    [Test]
    public async Task SignIn_SendsAUserWithNoUsernameToTheirProfile()
    {
        using HttpResponseMessage response = await ReturnFromDiscordAsync("/eternals/ravah");

        using (Assert.EnterMultipleScope())
        {
            Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.Redirect));
            Assert.That(response.Headers.Location?.OriginalString, Is.EqualTo("/profile"));
        }
    }

    [Test]
    public async Task SignIn_SendsAUserWithAUsernameBackWhereTheyWere()
    {
        using (HttpClient client = CreateClient(await SignInThroughDiscordAsync()))
        {
            using HttpResponseMessage saved = await client.PutAsJsonAsync("/api/users/me/username", new { username = "Ravah_04" });
        }

        using HttpResponseMessage response = await ReturnFromDiscordAsync("/eternals/ravah");

        Assert.That(response.Headers.Location?.OriginalString, Is.EqualTo("/eternals/ravah"));
    }

    [Test]
    public async Task SignIn_FindsTheSameUser_TheNextTimeTheySignIn()
    {
        ClaimsPrincipal first = PrincipalOf(await SignInThroughDiscordAsync());
        ClaimsPrincipal second = PrincipalOf(await SignInThroughDiscordAsync());
        _factory.Discord.UserId = 80351110224678913;
        ClaimsPrincipal someoneElse = PrincipalOf(await SignInThroughDiscordAsync());

        using (Assert.EnterMultipleScope())
        {
            Assert.That(second.FindFirstValue(ClaimTypes.NameIdentifier), Is.EqualTo(first.FindFirstValue(ClaimTypes.NameIdentifier)));
            Assert.That(someoneElse.FindFirstValue(ClaimTypes.NameIdentifier), Is.Not.EqualTo(first.FindFirstValue(ClaimTypes.NameIdentifier)));
        }
    }

    [Test]
    public async Task SignIn_ReturnsSomeoneWhoCancelsAtDiscordWhereTheyWere_StillSignedOut()
    {
        using HttpResponseMessage response = await ReturnFromDiscordAsync("/eternals/ravah", "error=access_denied");

        using (Assert.EnterMultipleScope())
        {
            Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.Redirect));
            Assert.That(response.Headers.Location?.OriginalString, Is.EqualTo("/eternals/ravah"));
            Assert.That(SetCookies(response), Has.None.StartsWith(AuthCookiePrefix));
            Assert.That(SetCookies(response), Has.None.StartsWith(HintCookiePrefix));
        }
    }

    [Test]
    public async Task SetUsername_ReturnsTheUserWithTheirUsername()
    {
        using HttpClient client = CreateClient(await SignInThroughDiscordAsync());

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
        using HttpClient client = CreateClient(await SignInThroughDiscordAsync());

        using HttpResponseMessage response = await client.PutAsJsonAsync("/api/users/me/username", new { username });

        Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.BadRequest));
    }

    [Test]
    public async Task SetUsername_Returns409_WhenSomeoneHasTheUsername()
    {
        using (IServiceScope scope = _factory.Services.CreateScope())
        {
            TowerDbContext db = scope.ServiceProvider.GetRequiredService<TowerDbContext>();
            db.Users.Add(new User { DiscordId = 76561198000000002, Username = "Ravah" });
            await db.SaveChangesAsync();
        }

        using HttpClient client = CreateClient(await SignInThroughDiscordAsync());
        using HttpResponseMessage response = await client.PutAsJsonAsync("/api/users/me/username", new { username = "RAVAH" });

        Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.Conflict));
    }

    [Test]
    public async Task SetUsername_Returns404_ForABannedUser()
    {
        using HttpClient client = CreateClient(await SignInThroughDiscordAsync());
        using (IServiceScope scope = _factory.Services.CreateScope())
        {
            TowerDbContext db = scope.ServiceProvider.GetRequiredService<TowerDbContext>();
            await db.Users.Where(user => user.DiscordId > 2).ExecuteUpdateAsync(set => set.SetProperty(user => user.IsBanned, true));
        }

        using HttpResponseMessage response = await client.PutAsJsonAsync("/api/users/me/username", new { username = "Ravah" });

        Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.NotFound));
    }

    [Test]
    public async Task SetUsername_Returns401_WhenTheAccountWasDeletedButTheCookieStillWorks()
    {
        using HttpClient client = CreateClient(await SignInThroughDiscordAsync());
        using (IServiceScope scope = _factory.Services.CreateScope())
        {
            TowerDbContext db = scope.ServiceProvider.GetRequiredService<TowerDbContext>();
            await db.Users.Where(user => user.DiscordId > 2).ExecuteDeleteAsync();
        }

        using HttpResponseMessage response = await client.PutAsJsonAsync("/api/users/me/username", new { username = "Ravah" });

        Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.Unauthorized));
    }

    [Test]
    public async Task SetUsername_Returns403_OnceTheUsernameIsSet()
    {
        using HttpClient client = CreateClient(await SignInThroughDiscordAsync());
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

        Assert.That(profile, Is.EqualTo(new UserProfile(id, "Ravah", Role.User, FakeDiscord.RavahAvatarUrl, false, false)));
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
        string cookie = await SignInThroughDiscordAsync();
        using (IServiceScope scope = _factory.Services.CreateScope())
        {
            await scope.ServiceProvider.GetRequiredService<TowerDbContext>().Users.Where(user => user.DiscordId > 2).ExecuteDeleteAsync();
        }

        using HttpClient client = CreateClient(cookie);
        using HttpResponseMessage response = await client.GetAsync("/api/users/me");

        Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.Unauthorized));
    }

    [Test]
    public async Task Logout_ExpiresTheSignInCookie()
    {
        using HttpClient client = CreateClient(await SignInThroughDiscordAsync());

        using HttpResponseMessage response = await client.PostAsync("/api/auth/logout", null);
        List<string> cookies = response.Headers.GetValues("Set-Cookie").ToList();
        string authCookie = cookies.Single(cookie => cookie.StartsWith(AuthCookiePrefix, StringComparison.Ordinal));
        string hintCookie = cookies.Single(cookie => cookie.StartsWith(HintCookiePrefix, StringComparison.Ordinal));

        using (Assert.EnterMultipleScope())
        {
            Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.NoContent));
            Assert.That(authCookie, Does.StartWith("towerhub.auth=;"));
            Assert.That(authCookie, Does.Contain("expires=Thu, 01 Jan 1970"));
            Assert.That(hintCookie, Does.StartWith("towerhub.signedin=;"));
            Assert.That(hintCookie, Does.Contain("expires=Thu, 01 Jan 1970"));
        }
    }

    [Test]
    public async Task SignIn_SetsAHintCookieTheClientCanRead()
    {
        using HttpResponseMessage response = await ReturnFromDiscordAsync("/");
        string hintCookie = response.Headers.GetValues("Set-Cookie")
            .Single(cookie => cookie.StartsWith(HintCookiePrefix, StringComparison.Ordinal));

        using (Assert.EnterMultipleScope())
        {
            Assert.That(hintCookie, Does.Not.Contain("httponly").IgnoreCase);
            Assert.That(hintCookie, Does.Contain("expires="));
        }
    }

    [Test]
    public async Task GetCurrent_RenewsTheHintCookie()
    {
        using HttpClient client = CreateClient(await SignInThroughDiscordAsync());

        using HttpResponseMessage response = await client.GetAsync("/api/users/me");

        Assert.That(SetCookies(response), Has.Some.StartsWith(HintCookiePrefix));
    }

    // A deploy starts a new container, which can only read the cookies made before it with keys from the database. A
    // second test host would prove nothing, as without the database ASP.NET keeps keys in a folder both hosts share.
    [Test]
    public async Task SignIn_KeepsTheCookiesKeysInTheDatabase_SoSessionsOutlastADeploy()
    {
        await SignInThroughDiscordAsync();

        using IServiceScope scope = _factory.Services.CreateScope();
        bool hasKeys = await scope.ServiceProvider.GetRequiredService<TowerDbContext>().DataProtectionKeys.AnyAsync();

        Assert.That(hasKeys, Is.True);
    }

    // What the sign-in carries through Discord and back, read from the state Discord returns with.
    private async Task<AuthenticationProperties?> SignInPropertiesAsync(string returnUrl)
    {
        using HttpClient client = CreateClient();
        using HttpResponseMessage response = await client.GetAsync($"/api/auth/discord/login?returnUrl={Uri.EscapeDataString(returnUrl)}");
        string state = QueryHelpers.ParseQuery(response.Headers.Location!.Query)["state"].ToString();
        DiscordAuthenticationOptions discord = _factory.Services.GetRequiredService<IOptionsMonitor<DiscordAuthenticationOptions>>()
            .Get(DiscordAuthenticationDefaults.AuthenticationScheme);
        return discord.StateDataFormat.Unprotect(state);
    }

    // Saved straight to the database, as someone who signed in before.
    private async Task<int> AddUserAsync(string? username)
    {
        using IServiceScope scope = _factory.Services.CreateScope();
        TowerDbContext db = scope.ServiceProvider.GetRequiredService<TowerDbContext>();
        User user = new User { DiscordId = FakeDiscord.RavahId, Username = username, AvatarUrl = FakeDiscord.RavahAvatarUrl };
        db.Users.Add(user);
        await db.SaveChangesAsync();
        return user.Id;
    }

    /// <summary>Signs in the way a browser does, with <see cref="FakeDiscord"/> as Discord, and returns the sign-in cookie.</summary>
    private async Task<string> SignInThroughDiscordAsync()
    {
        using HttpResponseMessage response = await ReturnFromDiscordAsync("/");
        return SetCookies(response).Single(cookie => cookie.StartsWith(AuthCookiePrefix, StringComparison.Ordinal));
    }

    /// <summary>
    /// Starts a sign-in, then comes back the way Discord sends the browser back: with a code to swap for the account, or
    /// the answer given. Returns what the callback answers.
    /// </summary>
    private async Task<HttpResponseMessage> ReturnFromDiscordAsync(string returnUrl, string answer = "code=code")
    {
        using HttpClient client = CreateClient();
        using HttpResponseMessage challenge = await client.GetAsync($"/api/auth/discord/login?returnUrl={Uri.EscapeDataString(returnUrl)}");
        string state = QueryHelpers.ParseQuery(challenge.Headers.Location!.Query)["state"].ToString();
        using HttpRequestMessage callback = new HttpRequestMessage(HttpMethod.Get, $"/api/auth/discord/callback?{answer}&state={Uri.EscapeDataString(state)}");
        // The cookie that ties Discord's answer to the browser that asked.
        callback.Headers.Add("Cookie", string.Join("; ", SetCookies(challenge)));
        return await client.SendAsync(callback);
    }

    // Each cookie the response sets, as name=value.
    private static List<string> SetCookies(HttpResponseMessage response)
    {
        return response.Headers.TryGetValues("Set-Cookie", out IEnumerable<string>? cookies)
            ? cookies.Select(cookie => cookie.Split(';')[0]).ToList()
            : [];
    }

    // Who the app reads the sign-in cookie as.
    private ClaimsPrincipal PrincipalOf(string cookie)
    {
        CookieAuthenticationOptions options = _factory.Services.GetRequiredService<IOptionsMonitor<CookieAuthenticationOptions>>()
            .Get(CookieAuthenticationDefaults.AuthenticationScheme);
        return options.TicketDataFormat.Unprotect(cookie[AuthCookiePrefix.Length..])!.Principal;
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
