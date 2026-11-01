using System.Net;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.DependencyInjection;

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
        using HttpClient client = _factory.CreateClient();

        HttpResponseMessage response = await client.GetAsync("/api/health");

        Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.OK));
        Assert.That(await response.Content.ReadAsStringAsync(), Is.EqualTo("Healthy"));
    }

    [Test]
    public async Task GameData_IsCompressed_WhenTheCallerAccepts()
    {
        // The handler would decompress it for the test, so ask for it raw.
        using HttpClient client = _factory.CreateClient();
        client.DefaultRequestHeaders.AcceptEncoding.ParseAdd("br");

        HttpResponseMessage response = await client.GetAsync("/api/system/gamedata");

        Assert.That(response.Content.Headers.ContentEncoding, Does.Contain("br"));
    }

    [Test]
    public async Task UnhandledException_ReturnsAJsonProblem_WithoutTheExceptionsDetail()
    {
        using WebApplicationFactory<Program> faulty = _factory.WithWebHostBuilder(builder => builder.ConfigureTestServices(
            services => services.AddControllers().AddApplicationPart(typeof(FaultController).Assembly)));
        using HttpClient client = faulty.CreateClient();

        HttpResponseMessage response = await client.GetAsync("/api/fault");

        Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.InternalServerError));
        Assert.That(response.Content.Headers.ContentType?.MediaType, Is.EqualTo("application/problem+json"));
        Assert.That(await response.Content.ReadAsStringAsync(), Does.Not.Contain("the secret"));
    }
}

/// <summary>Only the test above adds it to the API, by way of an application part.</summary>
[ApiController]
[Route("api/fault")]
public class FaultController : ControllerBase
{
    [HttpGet]
    public IActionResult Get()
    {
        throw new InvalidOperationException("the secret");
    }
}
