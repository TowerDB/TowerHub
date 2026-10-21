using System.Xml.Linq;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Tower.Server.Utilities;

namespace Tower.Server.Tests;

public class SitemapTests
{
    private static readonly XNamespace Sitemaps = "http://www.sitemaps.org/schemas/sitemap/0.9";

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

    // The API reads through its own connection, so the test commits the seed.
    [TearDown]
    public async Task ResetAsync()
    {
        await _factory.ResetAsync();
    }

    [Test]
    public async Task Get_ListsThePublicPages_AndEveryEternal_OnTheSitesDomain()
    {
        List<string> slugs;
        using (var scope = _factory.Services.CreateScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<TowerDbContext>();
            await db.Database.OpenConnectionAsync();
            await TestDatabase.SeedAsync(db);
            slugs = await db.Eternals.Select(eternal => eternal.Slug).ToListAsync();
        }

        using var client = _factory.CreateClient();
        var response = await client.GetAsync("/sitemap.xml");
        var sitemap = XDocument.Parse(await response.Content.ReadAsStringAsync());
        var locations = sitemap.Root!.Elements(Sitemaps + "url").Select(url => url.Element(Sitemaps + "loc")!.Value);

        using (Assert.EnterMultipleScope())
        {
            Assert.That(response.Content.Headers.ContentType?.MediaType, Is.EqualTo("application/xml"));
            Assert.That(slugs, Is.Not.Empty);
            Assert.That(locations, Is.EquivalentTo(
                new[] { "/", "/eternals", "/items", "/builds", "/guides", "/news", "/draft", "/privacy" }
                    .Select(path => $"https://towerdb.gg{path}")
                    .Concat(slugs.Select(slug => $"https://towerdb.gg/eternals/{slug}"))));
        }
    }
}
