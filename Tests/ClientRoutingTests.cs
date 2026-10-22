using System.Net;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;

namespace Tower.Server.Tests;

public class ClientRoutingTests
{
    private string _webRoot = null!;
    private TowerApiFactory _factory = null!;
    private WebApplicationFactory<Program> _withClient = null!;

    // Test builds don't include the built client, so an index.html stands in for it.
    [OneTimeSetUp]
    public void CreateFactory()
    {
        _webRoot = Directory.CreateTempSubdirectory().FullName;
        File.WriteAllText(Path.Combine(_webRoot, "index.html"), "<!doctype html><title>Tower</title>");
        _factory = new TowerApiFactory();
        _withClient = _factory.WithWebHostBuilder(builder => builder.UseWebRoot(_webRoot));
    }

    [OneTimeTearDown]
    public void DisposeFactory()
    {
        _withClient.Dispose();
        _factory.Dispose();
        Directory.Delete(_webRoot, recursive: true);
    }

    [Test]
    public async Task ClientRoute_LoadsTheClient()
    {
        using HttpClient client = _withClient.CreateClient();

        HttpResponseMessage response = await client.GetAsync("/eternals/ravah");

        Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.OK));
        Assert.That(await response.Content.ReadAsStringAsync(), Does.Contain("<title>Tower</title>"));
    }

    [Test]
    public async Task ClientRoute_MakesTheBrowserCheckForANewClient()
    {
        using HttpClient client = _withClient.CreateClient();

        HttpResponseMessage response = await client.GetAsync("/eternals/ravah");

        Assert.That(response.Headers.CacheControl?.NoCache, Is.True);
    }

    [Test]
    public async Task UnknownAssetRoute_ReturnsNotFound_RatherThanTheClient()
    {
        using HttpClient client = _withClient.CreateClient();

        // No extension, so the client fallback would otherwise take it.
        HttpResponseMessage response = await client.GetAsync("/assets/missing");

        Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.NotFound));
    }
}
