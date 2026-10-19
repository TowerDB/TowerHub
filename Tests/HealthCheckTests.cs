using System.Net;

namespace Tower.Server.Tests;

public class HealthCheckTests
{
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
    public async Task Health_ReportsHealthy_WhenDatabaseIsReachable()
    {
        using var client = _factory.CreateClient();

        var response = await client.GetAsync("/api/health");

        Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.OK));
        Assert.That(await response.Content.ReadAsStringAsync(), Is.EqualTo("Healthy"));
    }
}
