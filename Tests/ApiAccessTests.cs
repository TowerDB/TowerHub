using System.Net;
using System.Net.Http.Json;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;

namespace Tower.Server.Tests;

public class ApiAccessTests
{
    private const string BotKey = "test-bot-key";

    private TowerApiFactory _factory = null!;
    private WebApplicationFactory<Program> _restricted = null!;

    [OneTimeSetUp]
    public void CreateFactory()
    {
        _factory = new TowerApiFactory();
        _restricted = _factory.WithWebHostBuilder(builder =>
        {
            builder.UseSetting("Api:RestrictAccess", "true");
            builder.UseSetting("RateLimit:Reads:BotKey", BotKey);
        });
    }

    [OneTimeTearDown]
    public void DisposeFactory()
    {
        _restricted.Dispose();
        _factory.Dispose();
    }

    [TestCase(null)]
    [TestCase("cross-site")]
    [TestCase("same-site")]
    [TestCase("none")]
    public async Task Reads_Return403_WhenThisSitesPageDidNotMakeThem(string? fetchSite)
    {
        HttpResponseMessage response = await SendAsync(HttpMethod.Get, "/api/guides", fetchSite);

        Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.Forbidden));
    }

    [Test]
    public async Task Reads_AreServed_WhenThisSitesPageMakesThem()
    {
        HttpResponseMessage response = await SendAsync(HttpMethod.Get, "/api/guides", "same-origin");

        Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.OK));
    }

    [Test]
    public async Task Reads_AreServed_WhenTheBotKeyIsSent()
    {
        HttpResponseMessage response = await SendAsync(HttpMethod.Get, "/api/guides", fetchSite: null, BotKey);

        Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.OK));
    }

    [Test]
    public async Task Reads_Return403_WhenTheBotKeyIsWrong()
    {
        HttpResponseMessage response = await SendAsync(HttpMethod.Get, "/api/guides", fetchSite: null, "wrong-key");

        Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.Forbidden));
    }

    [Test]
    public async Task Writes_Return403_WhenOnlyTheBotKeyIsSent()
    {
        HttpResponseMessage response = await SendAsync(HttpMethod.Post, "/api/guides", fetchSite: null, BotKey);

        Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.Forbidden));
    }

    [Test]
    public async Task Writes_ReachTheApi_WhenThisSitesPageMakesThem()
    {
        HttpResponseMessage response = await SendAsync(HttpMethod.Post, "/api/guides", "same-origin");

        Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.Unauthorized));
    }

    [TestCase("/api/health")]
    [TestCase("/api/auth/discord/login")]
    [TestCase("/sitemap.xml")]
    [TestCase("/")]
    public async Task OpenAddresses_AreNotRefused(string path)
    {
        HttpResponseMessage response = await SendAsync(HttpMethod.Get, path, fetchSite: null);

        Assert.That(response.StatusCode, Is.Not.EqualTo(HttpStatusCode.Forbidden));
    }

    private async Task<HttpResponseMessage> SendAsync(HttpMethod method, string path, string? fetchSite, string? botKey = null)
    {
        using HttpClient client = _restricted.CreateClient(new WebApplicationFactoryClientOptions { AllowAutoRedirect = false });
        using HttpRequestMessage request = new(method, path);
        if (fetchSite is not null)
        {
            request.Headers.Add("Sec-Fetch-Site", fetchSite);
        }

        if (botKey is not null)
        {
            request.Headers.Add("X-Bot-Key", botKey);
        }

        if (method == HttpMethod.Post)
        {
            request.Content = JsonContent.Create(new { });
        }

        return await client.SendAsync(request);
    }
}
