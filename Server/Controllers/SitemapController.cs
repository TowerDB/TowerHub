using System.Xml.Linq;
using Microsoft.AspNetCore.Mvc;
using Tower.Server.Accessors;
using Tower.Server.Models.Responses;
using Tower.Server.Utilities.Cache;

namespace Tower.Server.Controllers;

/// <summary>Served at the root rather than under /api, because crawlers look for the sitemap there.</summary>
[ApiController]
public class SitemapController(GameDataCache cache, GuideAccessor guides, BuildAccessor builds, NewsAccessor news) : ControllerBase
{
    // The same domain as the client's canonical links, whichever domain the request came in on.
    private const string SiteUrl = "https://towerhub.io";
    private static readonly XNamespace Sitemaps = "http://www.sitemaps.org/schemas/sitemap/0.9";

    // Every page with a fixed address, except private ones such as /profile.
    private static readonly string[] Pages =
    [
        "/", "/eternals", "/items", "/builds", "/guides", "/news", "/explore", "/explore/maps", "/explore/terminology", "/draft", "/privacy"
    ];

    [HttpGet("/sitemap.xml")]
    public async Task<ContentResult> GetAsync(CancellationToken cancellationToken)
    {
        GameData game = await cache.GetAsync(cancellationToken);
        List<string> guideSlugs = await guides.GetSlugsAsync(cancellationToken);
        List<string> buildSlugs = await builds.GetSlugsAsync(cancellationToken);
        List<string> newsSlugs = await news.GetSlugsAsync(cancellationToken);
        IEnumerable<string> paths = Pages
            .Concat(game.Eternals.Select(eternal => $"/eternals/{Uri.EscapeDataString(eternal.Slug)}"))
            .Concat(game.Items.Select(item => $"/items/{Uri.EscapeDataString(item.Slug)}"))
            .Concat(guideSlugs.Select(slug => $"/guides/{slug}"))
            .Concat(buildSlugs.Select(slug => $"/builds/{slug}"))
            .Concat(newsSlugs.Select(slug => $"/news/{Uri.EscapeDataString(slug)}"));

        XDocument sitemap = new(
            new XDeclaration("1.0", "utf-8", null),
            new XElement(Sitemaps + "urlset", paths.Select(path => new XElement(Sitemaps + "url", new XElement(Sitemaps + "loc", SiteUrl + path)))));
        // XDocument.ToString leaves out the declaration.
        return Content($"{sitemap.Declaration}\n{sitemap}", "application/xml");
    }
}
