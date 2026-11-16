using System.Net;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Tower.Server.Enums;
using Tower.Server.Models.Entities;
using Tower.Server.Utilities;
using Tower.Server.Utilities.Cache;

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
        File.WriteAllText(
            Path.Combine(_webRoot, "index.html"),
            """
            <!doctype html><title>Tower</title>
            <meta property="og:title" content="Tower" />
            <meta property="og:description" content="The site." />
            <meta property="og:url" content="https://towerhub.io/" />
            <meta property="og:image" content="https://towerhub.io/og-image.webp" />
            <meta property="og:image:width" content="1200" />
            <meta name="twitter:image" content="https://towerhub.io/og-image.webp" />
            <link rel="preload" as="image" href="/assets/hero.webp" data-home-only />
            """);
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

    // The guides, news and users the tests add are committed, as the API reads through its own connection. This goes
    // through the client's host, as a second host would push the run past the twenty EF allows before it warns.
    [TearDown]
    public async Task ResetAsync()
    {
        using IServiceScope scope = _withClient.Services.CreateScope();
        TowerDbContext db = scope.ServiceProvider.GetRequiredService<TowerDbContext>();
        await db.Guides.ExecuteDeleteAsync();
        await db.NewsArticles.ExecuteDeleteAsync();
        await db.Users.Where(user => user.DiscordId > 2).ExecuteDeleteAsync();
        _withClient.Services.GetRequiredService<ContentCache>().Invalidate();
        _withClient.Services.GetRequiredService<SteamNewsCheck>().Invalidate();
    }

    [Test]
    public async Task ClientRoute_LoadsTheClient()
    {
        using HttpClient client = _withClient.CreateClient();

        HttpResponseMessage response = await client.GetAsync("/eternals");

        Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.OK));
        Assert.That(await response.Content.ReadAsStringAsync(), Does.Contain("<title>Tower</title>"));
    }

    [Test]
    public async Task ClientRoute_MakesTheBrowserCheckForANewClient()
    {
        using HttpClient client = _withClient.CreateClient();

        HttpResponseMessage response = await client.GetAsync("/eternals");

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

    [Test]
    public async Task ClientRoute_KeepsTheDefaultPreview_WhenThePageHasNothingOfItsOwn()
    {
        using HttpClient client = _withClient.CreateClient();

        string html = await client.GetStringAsync("/eternals/");

        Assert.That(html, Does.Contain("""<meta property="og:title" content="Tower" />"""));
        Assert.That(html, Does.Contain("""<meta property="og:url" content="https://towerhub.io/eternals" />"""));
    }

    [Test]
    public async Task Home_KeepsTheBannerPreload()
    {
        using HttpClient client = _withClient.CreateClient();

        string html = await client.GetStringAsync("/");

        Assert.That(html, Does.Contain("""<link rel="preload" as="image" href="/assets/hero.webp" />"""));
    }

    [Test]
    public async Task OtherPages_DropTheBannerPreload()
    {
        using HttpClient client = _withClient.CreateClient();

        string html = await client.GetStringAsync("/eternals");

        Assert.That(html, Does.Not.Contain("hero.webp"));
    }

    [Test]
    public async Task Guide_GivesItsOwnPreview_AndEscapesIt()
    {
        await AddGuideAsync("ravah-101", "Ravah <101>", "Getting \"started\" with Ravah.", isPublished: true);
        using HttpClient client = _withClient.CreateClient();

        HttpResponseMessage response = await client.GetAsync("/guides/Ravah-101");
        string html = await response.Content.ReadAsStringAsync();

        Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.OK));
        Assert.That(html, Does.Contain("<title>Ravah &lt;101&gt; — TowerHub</title>"));
        Assert.That(html, Does.Contain("""<meta property="og:title" content="Ravah &lt;101&gt; — TowerHub" />"""));
        Assert.That(html, Does.Contain("""<meta property="og:description" content="Getting &quot;started&quot; with Ravah." />"""));
        Assert.That(html, Does.Contain("""<meta property="og:url" content="https://towerhub.io/guides/Ravah-101" />"""));
    }

    [Test]
    public async Task UnknownSlug_ReturnsTheClientWithANotFoundStatus()
    {
        using HttpClient client = _withClient.CreateClient();

        foreach (string path in new[] { "/guides/nope", "/builds/nope", "/news/nope", "/eternals/nope", "/items/nope" })
        {
            HttpResponseMessage response = await client.GetAsync(path);

            Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.NotFound), path);
            Assert.That(await response.Content.ReadAsStringAsync(), Does.Contain("<title>Tower</title>"), path);
        }
    }

    [Test]
    public async Task Draft_ReturnsTheClientWithANotFoundStatus()
    {
        await AddGuideAsync("my-draft", "My draft", "Not ready.", isPublished: false);
        using HttpClient client = _withClient.CreateClient();

        HttpResponseMessage response = await client.GetAsync("/guides/my-draft");

        Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.NotFound));
        Assert.That(await response.Content.ReadAsStringAsync(), Does.Not.Contain("My draft"));
    }

    [Test]
    public async Task NewPages_AreTheClientsOwn_NotUnknownSlugs()
    {
        using HttpClient client = _withClient.CreateClient();

        foreach (string path in new[] { "/guides/new", "/builds/new", "/news/new" })
        {
            HttpResponseMessage response = await client.GetAsync(path);

            Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.OK), path);
        }
    }

    [Test]
    public async Task NewsArticle_UsesItsCover_AsThePreviewImage()
    {
        using (IServiceScope scope = _withClient.Services.CreateScope())
        {
            TowerDbContext db = scope.ServiceProvider.GetRequiredService<TowerDbContext>();
            db.NewsArticles.Add(new NewsArticle
            {
                Slug = "patch-notes",
                Category = NewsCategory.PatchNotes,
                Title = "Patch notes",
                Summary = "What changed.",
                Body = "Everything.",
                ImageUrl = "https://cdn.example.com/cover.jpg",
                PublishedAt = new DateTimeOffset(2026, 10, 1, 12, 0, 0, TimeSpan.Zero),
                Author = new User { DiscordId = 76561198000000002, Username = "Writer", UserRole = Role.Creator },
            });
            await db.SaveChangesAsync();
        }

        using HttpClient client = _withClient.CreateClient();

        string html = await client.GetStringAsync("/news/patch-notes");

        Assert.That(html, Does.Contain("""<meta property="og:image" content="https://cdn.example.com/cover.jpg" />"""));
        Assert.That(html, Does.Contain("""<meta name="twitter:image" content="https://cdn.example.com/cover.jpg" />"""));
        Assert.That(html, Does.Not.Contain("og:image:width"));
    }

    private async Task AddGuideAsync(string slug, string title, string summary, bool isPublished)
    {
        using IServiceScope scope = _withClient.Services.CreateScope();
        TowerDbContext db = scope.ServiceProvider.GetRequiredService<TowerDbContext>();
        db.Guides.Add(new Guide
        {
            Slug = slug,
            Author = new User { DiscordId = 76561198000000001, Username = "Ravah", UserRole = Role.Creator },
            Title = title,
            Summary = summary,
            Body = "Open with The Parliament.",
            IsPublished = isPublished,
            PublishedAt = new DateTimeOffset(2026, 10, 1, 12, 0, 0, TimeSpan.Zero),
        });
        await db.SaveChangesAsync();
    }
}
