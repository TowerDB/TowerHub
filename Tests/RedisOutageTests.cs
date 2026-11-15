using System.Net;
using System.Net.Sockets;
using System.Text.Json;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Testcontainers.Redis;
using Tower.Server.Utilities.Cache;

namespace Tower.Server.Tests;

/// <summary>An app that starts while Redis is down, and Redis coming up afterwards, on a port that survives its restart.</summary>
public class RedisOutageTests
{
    private RedisContainer _redis = null!;
    private TowerApiFactory _factory = null!;
    private int _port;

    /// <summary>Stands in for Discord's webhook and keeps what was posted.</summary>
    private class Webhook : HttpMessageHandler
    {
        public List<string> Messages { get; } = [];

        protected override async Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancellationToken)
        {
            using JsonDocument body = JsonDocument.Parse(await request.Content!.ReadAsStringAsync(cancellationToken));
            Messages.Add(body.RootElement.GetProperty("content").GetString()!);
            return new HttpResponseMessage(HttpStatusCode.NoContent);
        }
    }

    [OneTimeSetUp]
    public void CreateReplica()
    {
        using TcpListener listener = new(IPAddress.Loopback, 0);
        listener.Start();
        _port = ((IPEndPoint)listener.LocalEndpoint).Port;
        listener.Stop();

        // Not started: Redis is down while the app starts.
        _redis = new RedisBuilder("redis:8-alpine").WithPortBinding(_port, 6379).Build();
        _factory = new TowerApiFactory { Redis = $"127.0.0.1:{_port},connectTimeout=500,syncTimeout=1000" };
    }

    [OneTimeTearDown]
    public async Task StopReplicaAsync()
    {
        _factory.Dispose();
        await _redis.DisposeAsync();
    }

    [Test]
    public async Task ARedisThatIsDownAtBoot_IsReported_AndListenedToOnceItIsUp()
    {
        Webhook webhook = new();
        using WebApplicationFactory<Program> app = _factory.WithWebHostBuilder(builder =>
        {
            builder.ConfigureAppConfiguration((_, configuration) => configuration.AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["Discord:CacheWebhook"] = "https://discord.test/webhook",
            }));
            builder.ConfigureTestServices(services => services.AddHttpClient<DiscordClient>().ConfigurePrimaryHttpMessageHandler(() => webhook));
        });
        using HttpClient client = app.CreateClient();
        CacheSignals signals = app.Services.GetRequiredService<CacheSignals>();
        RedisMonitor monitor = app.Services.GetRequiredService<RedisMonitor>();
        TestClock clock = (TestClock)app.Services.GetRequiredService<TimeProvider>();

        await monitor.TickAsync();
        string healthWhileDown = await client.GetStringAsync("/api/health");
        int messagesBeforeTwoMinutes = webhook.Messages.Count;
        clock.Advance(TimeSpan.FromMinutes(3));
        await monitor.TickAsync();
        List<string> whileDown = [.. webhook.Messages];

        await _redis.StartAsync();
        // The connection retries on its own, so this waits for it.
        for (int attempt = 0; attempt < 120 && !signals.IsListening; attempt++)
        {
            await Task.Delay(TimeSpan.FromMilliseconds(500));
            await monitor.TickAsync();
        }

        string healthWhenUp = await client.GetStringAsync("/api/health");

        using (Assert.EnterMultipleScope())
        {
            Assert.That(healthWhileDown, Is.EqualTo("Degraded"));
            Assert.That(messagesBeforeTwoMinutes, Is.Zero);
            Assert.That(whileDown, Has.Count.EqualTo(1));
            Assert.That(whileDown[0], Does.Contain("unreachable"));
            Assert.That(signals.IsListening, Is.True);
            Assert.That(webhook.Messages, Has.Count.EqualTo(2));
            Assert.That(webhook.Messages[1], Does.Contain("reachable again"));
            Assert.That(healthWhenUp, Is.EqualTo("Healthy"));
        }
    }
}
