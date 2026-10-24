using System.Net;
using System.Net.Http.Json;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;

namespace Tower.Server.Tests;

public class RateLimitTests
{
    private const int Burst = 3;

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

    [Test]
    public async Task Writes_Return429WithoutRetryAfter_WhenTheBurstIsUsedUp()
    {
        using WebApplicationFactory<Program> limited = _factory.WithWebHostBuilder(builder => builder.UseSetting("RateLimit:Writes:Burst", Burst.ToString()));
        using HttpClient client = limited.CreateClient();

        for (int i = 0; i < Burst; i++)
        {
            HttpResponseMessage allowed = await client.PostAsJsonAsync("/api/guides", new { });
            Assert.That(allowed.StatusCode, Is.Not.EqualTo(HttpStatusCode.TooManyRequests));
        }

        HttpResponseMessage rejected = await client.PostAsJsonAsync("/api/guides", new { });

        Assert.That(rejected.StatusCode, Is.EqualTo(HttpStatusCode.TooManyRequests));
        Assert.That(rejected.Headers.RetryAfter, Is.Null);
    }

    [Test]
    public async Task Reads_AreNotLimited_WhenWritesAreUsedUp()
    {
        using WebApplicationFactory<Program> limited = _factory.WithWebHostBuilder(builder => builder.UseSetting("RateLimit:Writes:Burst", "1"));
        using HttpClient client = limited.CreateClient();
        await client.PostAsJsonAsync("/api/guides", new { });
        await client.PostAsJsonAsync("/api/guides", new { });

        for (int i = 0; i < Burst * 2; i++)
        {
            HttpResponseMessage response = await client.GetAsync("/api/health");
            Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.OK));
        }
    }
}
