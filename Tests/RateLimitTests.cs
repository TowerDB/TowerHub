using System.Net;
using System.Net.Http.Json;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;

namespace Tower.Server.Tests;

public class RateLimitTests
{
    private const int Burst = 3;
    private const int ReadsPerMinute = 8;
    private const int SearchesPerMinute = 3;
    private const string BotKey = "test-bot-key";

    private TowerApiFactory _factory = null!;
    // One host for every test, each using its own address, since a host costs EF a new service provider and it allows 20.
    private WebApplicationFactory<Program> _limited = null!;

    [OneTimeSetUp]
    public void CreateFactory()
    {
        _factory = new TowerApiFactory();
        _limited = _factory.WithWebHostBuilder(builder =>
        {
            builder.UseSetting("RateLimit:Writes:Burst", Burst.ToString());
            builder.UseSetting("RateLimit:Reads:PerMinute", ReadsPerMinute.ToString());
            builder.UseSetting("RateLimit:Reads:SearchesPerMinute", SearchesPerMinute.ToString());
            builder.UseSetting("RateLimit:Reads:BotKey", BotKey);
        });
    }

    [OneTimeTearDown]
    public void DisposeFactory()
    {
        _limited.Dispose();
        _factory.Dispose();
    }

    [Test]
    public async Task Writes_Return429WithoutRetryAfter_WhenTheBurstIsUsedUp()
    {
        using HttpClient client = _limited.CreateClient();

        for (int i = 0; i < Burst; i++)
        {
            HttpResponseMessage allowed = await SendAsync(client, HttpMethod.Post, "203.0.113.20", "/api/guides");
            Assert.That(allowed.StatusCode, Is.Not.EqualTo(HttpStatusCode.TooManyRequests));
        }

        HttpResponseMessage rejected = await SendAsync(client, HttpMethod.Post, "203.0.113.20", "/api/guides");

        Assert.That(rejected.StatusCode, Is.EqualTo(HttpStatusCode.TooManyRequests));
        Assert.That(rejected.Headers.RetryAfter, Is.Null);
    }

    [Test]
    public async Task Reads_AreNotLimited_WhenWritesAreUsedUp()
    {
        using HttpClient client = _limited.CreateClient();
        for (int i = 0; i <= Burst; i++)
        {
            await SendAsync(client, HttpMethod.Post, "203.0.113.21", "/api/guides");
        }

        await ExpectOkAsync(client, "203.0.113.21", "/api/guides", Burst);
    }

    [Test]
    public async Task Reads_Return429WithoutRetryAfter_WhenTheAddressUsesUpItsMinute()
    {
        using HttpClient client = _limited.CreateClient();

        await ExpectOkAsync(client, "203.0.113.10", "/api/guides", ReadsPerMinute);
        HttpResponseMessage rejected = await GetAsync(client, "203.0.113.10", "/api/guides");

        Assert.That(rejected.StatusCode, Is.EqualTo(HttpStatusCode.TooManyRequests));
        Assert.That(rejected.Headers.RetryAfter, Is.Null);
    }

    [Test]
    public async Task Reads_AreCountedPerAddress()
    {
        using HttpClient client = _limited.CreateClient();
        await ExpectOkAsync(client, "203.0.113.11", "/api/guides", ReadsPerMinute);

        await ExpectOkAsync(client, "203.0.113.12", "/api/guides", 1);
    }

    [Test]
    public async Task Searches_AreCountedAsReadsToo()
    {
        using HttpClient client = _limited.CreateClient();

        await ExpectOkAsync(client, "203.0.113.13", "/api/guides?search=a", SearchesPerMinute);
        await ExpectOkAsync(client, "203.0.113.13", "/api/guides", ReadsPerMinute - SearchesPerMinute);
        HttpResponseMessage rejected = await GetAsync(client, "203.0.113.13", "/api/guides");

        Assert.That(rejected.StatusCode, Is.EqualTo(HttpStatusCode.TooManyRequests));
    }

    [TestCase("/api/guides?search=bleed", "203.0.113.14")]
    [TestCase("/api/builds?search=bleed", "203.0.113.15")]
    [TestCase("/api/system/search?q=bleed", "203.0.113.16")]
    public async Task Searches_Return429_WhenTheAddressUsesUpItsSearches(string path, string address)
    {
        using HttpClient client = _limited.CreateClient();

        await ExpectOkAsync(client, address, path, SearchesPerMinute);
        HttpResponseMessage rejected = await GetAsync(client, address, path);

        Assert.That(rejected.StatusCode, Is.EqualTo(HttpStatusCode.TooManyRequests));
    }

    [Test]
    public async Task Lists_AreStillServed_WhenTheSearchesAreUsedUp()
    {
        using HttpClient client = _limited.CreateClient();
        await ExpectOkAsync(client, "203.0.113.17", "/api/guides?search=bleed", SearchesPerMinute);

        await ExpectOkAsync(client, "203.0.113.17", "/api/guides", 2);
        await ExpectOkAsync(client, "203.0.113.17", "/api/guides?search=%20", 1);
    }

    [TestCase("/api/guides", "203.0.113.30")]
    [TestCase("/api/guides?search=bleed", "203.0.113.31")]
    public async Task Reads_AreNotLimited_WhenTheBotKeyIsSent(string path, string address)
    {
        using HttpClient client = _limited.CreateClient();

        for (int i = 0; i < ReadsPerMinute * 2; i++)
        {
            HttpResponseMessage response = await GetAsBotAsync(client, address, path, BotKey);
            Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.OK), $"{path} (request {i + 1})");
        }
    }

    [Test]
    public async Task Reads_AreStillLimited_WhenTheBotKeyIsWrong()
    {
        using HttpClient client = _limited.CreateClient();

        for (int i = 0; i < ReadsPerMinute; i++)
        {
            await GetAsBotAsync(client, "203.0.113.32", "/api/guides", "wrong-key");
        }
        HttpResponseMessage rejected = await GetAsBotAsync(client, "203.0.113.32", "/api/guides", "wrong-key");

        Assert.That(rejected.StatusCode, Is.EqualTo(HttpStatusCode.TooManyRequests));
    }

    [Test]
    public async Task Writes_AreStillLimited_WhenTheBotKeyIsSent()
    {
        using HttpClient client = _limited.CreateClient();

        for (int i = 0; i < Burst; i++)
        {
            using HttpRequestMessage allowed = new(HttpMethod.Post, "/api/guides") { Content = JsonContent.Create(new { }) };
            allowed.Headers.Add("X-Forwarded-For", "203.0.113.33");
            allowed.Headers.Add("X-Bot-Key", BotKey);
            await client.SendAsync(allowed);
        }
        using HttpRequestMessage request = new(HttpMethod.Post, "/api/guides") { Content = JsonContent.Create(new { }) };
        request.Headers.Add("X-Forwarded-For", "203.0.113.33");
        request.Headers.Add("X-Bot-Key", BotKey);
        HttpResponseMessage rejected = await client.SendAsync(request);

        Assert.That(rejected.StatusCode, Is.EqualTo(HttpStatusCode.TooManyRequests));
    }

    [Test]
    public async Task TheHealthCheckAndThePage_AreNotLimited()
    {
        using HttpClient client = _limited.CreateClient();

        for (int i = 0; i < ReadsPerMinute * 2; i++)
        {
            HttpResponseMessage health = await GetAsync(client, "203.0.113.18", "/api/health");
            HttpResponseMessage page = await GetAsync(client, "203.0.113.18", "/");

            Assert.That(health.StatusCode, Is.EqualTo(HttpStatusCode.OK));
            Assert.That(page.StatusCode, Is.Not.EqualTo(HttpStatusCode.TooManyRequests));
        }
    }

    private static async Task<HttpResponseMessage> GetAsBotAsync(HttpClient client, string address, string path, string key)
    {
        using HttpRequestMessage request = new(HttpMethod.Get, path);
        request.Headers.Add("X-Forwarded-For", address);
        request.Headers.Add("X-Bot-Key", key);

        return await client.SendAsync(request);
    }

    private static async Task<HttpResponseMessage> GetAsync(HttpClient client, string address, string path)
    {
        return await SendAsync(client, HttpMethod.Get, address, path);
    }

    private static async Task<HttpResponseMessage> SendAsync(HttpClient client, HttpMethod method, string address, string path)
    {
        using HttpRequestMessage request = new(method, path);
        request.Headers.Add("X-Forwarded-For", address);
        if (method == HttpMethod.Post)
        {
            request.Content = JsonContent.Create(new { });
        }

        return await client.SendAsync(request);
    }

    private static async Task ExpectOkAsync(HttpClient client, string address, string path, int times)
    {
        for (int i = 0; i < times; i++)
        {
            HttpResponseMessage response = await GetAsync(client, address, path);
            Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.OK), $"{path} (request {i + 1})");
        }
    }
}
