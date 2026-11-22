using System.Xml.Linq;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Tower.Server.Enums;
using Tower.Server.Models.Entities;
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
    public async Task Get_ListsThePublicPages_EveryEternal_EveryItemInTheGame_EveryGuide_EveryBuild_AndEveryNewsArticle_OnTheSitesDomain()
    {
        List<string> slugs;
        List<string> itemSlugs;
        Guide guide = new Guide
        {
            Slug = "ravah-101",
            Author = new User { DiscordId = 76561198000000001, Username = "Ravah", UserRole = Role.Creator },
            Title = "Ravah 101",
            Summary = "Getting started with Ravah.",
            Body = "Open with The Parliament.",
            PublishedAt = new DateTimeOffset(2026, 10, 1, 12, 0, 0, TimeSpan.Zero),
        };
        // Its items and patch are filled in once the seed has loaded.
        Build build = new Build
        {
            Slug = "shadow-hunter",
            Name = "Shadow Hunter",
            Summary = "Pick targets off from the smoke.",
            PublishedAt = new DateTimeOffset(2026, 10, 1, 12, 0, 0, TimeSpan.Zero),
        };
        NewsArticle article = new NewsArticle
        {
            Slug = "0-23-0-patch-notes",
            Category = NewsCategory.PatchNotes,
            Title = "0.23.0 Patch Notes",
            Summary = "What changed.",
            Body = "Fixed a crash.",
            PublishedAt = new DateTimeOffset(2026, 10, 1, 12, 0, 0, TimeSpan.Zero),
        };
        using (IServiceScope scope = _factory.Services.CreateScope())
        {
            TowerDbContext db = scope.ServiceProvider.GetRequiredService<TowerDbContext>();
            await db.Database.OpenConnectionAsync();
            await TestDatabase.SeedAsync(db);
            slugs = await db.Eternals.Select(eternal => eternal.Slug).ToListAsync();
            itemSlugs = await db.LatestItemVersions.Where(latest => latest.Version.IsActive).Select(latest => latest.Item.Slug).ToListAsync();
            db.Guides.Add(guide);
            List<int> itemIds = await db.Items.OrderBy(item => item.Id).Select(item => item.Id).Take(2).ToListAsync();
            build.Author = guide.Author;
            build.PatchId = await db.Patches.Select(patch => patch.Id).FirstAsync();
            build.CrownId = build.AmuletId = build.FirstWeaponId = build.AnchorId = build.ConsumableId = itemIds[0];
            build.SecondWeaponId = itemIds[1];
            db.Builds.Add(build);
            article.AuthorId = await db.Users.Where(user => user.Username == "Arkheron Official").Select(user => user.Id).SingleAsync();
            db.NewsArticles.Add(article);
            await db.SaveChangesAsync();
        }

        using HttpClient client = _factory.CreateClient();
        HttpResponseMessage response = await client.GetAsync("/sitemap.xml");
        XDocument sitemap = XDocument.Parse(await response.Content.ReadAsStringAsync());
        IEnumerable<string> locations = sitemap.Root!.Elements(Sitemaps + "url").Select(url => url.Element(Sitemaps + "loc")!.Value);

        using (Assert.EnterMultipleScope())
        {
            Assert.That(response.Content.Headers.ContentType?.MediaType, Is.EqualTo("application/xml"));
            Assert.That(slugs, Is.Not.Empty);
            Assert.That(itemSlugs, Is.Not.Empty);
            Assert.That(locations, Is.EquivalentTo(
                new[] { "/", "/eternals", "/items", "/builds", "/guides", "/news", "/clips", "/explore", "/explore/maps", "/explore/monsters", "/explore/terminology", "/draft", "/privacy" }
                    .Select(path => $"https://towerhub.io{path}")
                    .Concat(slugs.Select(slug => $"https://towerhub.io/eternals/{slug}"))
                    .Concat(itemSlugs.Select(slug => $"https://towerhub.io/items/{slug}"))
                    .Append($"https://towerhub.io/guides/{guide.Slug}")
                    .Append($"https://towerhub.io/builds/{build.Slug}")
                    .Append("https://towerhub.io/news/0-23-0-patch-notes")));
        }
    }
}
