using Tower.Server.Accessors;
using Tower.Server.Models.Responses;
using Tower.Server.Utilities.Cache;
using Tower.Server.Utilities.Extensions;

namespace Tower.Server.Utilities.Pages;

/// <summary>
/// Finds what a client page with a slug in its address is about, so a link preview and a search engine can tell it
/// from the rest, and tell an unknown one from a real one. Other addresses stay the client's to judge.
/// </summary>
public class ClientPageResolver(GameDataCache cache, GuideAccessor guides, BuildAccessor builds, NewsAccessor news)
{
    private static readonly PageHead Missing = new(Exists: false);

    public async Task<PageHead> ResolveAsync(string path, CancellationToken cancellationToken)
    {
        string[] segments = path.Split('/', StringSplitOptions.RemoveEmptyEntries);
        if (segments.Length != 2)
        {
            return new PageHead();
        }

        string slug = segments[1];
        switch (segments[0])
        {
            case "eternals":
                return await ResolveEternalAsync(slug, cancellationToken);
            case "items":
                return await ResolveItemAsync(slug, cancellationToken);
            case "guides" when !GuideExtensions.ReservedSlugs.Contains(slug, StringComparer.OrdinalIgnoreCase):
                return await ResolveGuideAsync(slug, cancellationToken);
            case "builds" when !BuildExtensions.ReservedSlugs.Contains(slug, StringComparer.OrdinalIgnoreCase):
                return await ResolveBuildAsync(slug, cancellationToken);
            case "news" when !NewsArticleExtensions.ReservedSlugs.Contains(slug, StringComparer.OrdinalIgnoreCase):
                return await ResolveNewsAsync(slug, cancellationToken);
            default:
                return new PageHead();
        }
    }

    // Worded as the client's EternalPage words it.
    private async Task<PageHead> ResolveEternalAsync(string slug, CancellationToken cancellationToken)
    {
        GameData game = await cache.GetAsync(cancellationToken);
        EternalDetails? eternal = game.Eternals.FirstOrDefault(eternal => eternal.Slug.Equals(slug, StringComparison.OrdinalIgnoreCase));

        return eternal is null
            ? Missing
            : new PageHead(eternal.Name, $"{eternal.Name}, {eternal.Title}: set bonus, items and abilities. {eternal.Description}");
    }

    private async Task<PageHead> ResolveItemAsync(string slug, CancellationToken cancellationToken)
    {
        GameData game = await cache.GetAsync(cancellationToken);
        ItemDetails? item = game.Items.FirstOrDefault(item => item.Slug.Equals(slug, StringComparison.OrdinalIgnoreCase));

        return item is null ? Missing : new PageHead(item.Name, item.Lore);
    }

    private async Task<PageHead> ResolveGuideAsync(string slug, CancellationToken cancellationToken)
    {
        // No one is signed in as far as a preview goes, so a draft is as missing as it is to any other reader.
        GuideDetails? guide = await guides.GetAsync(slug, null, cancellationToken);

        return guide is null ? Missing : new PageHead(guide.Title, guide.Summary);
    }

    private async Task<PageHead> ResolveBuildAsync(string slug, CancellationToken cancellationToken)
    {
        int? id = await builds.FindIdAsync(slug, cancellationToken);
        BuildDetails? build = id is null ? null : await builds.GetAsync(id.Value, null, cancellationToken);

        return build is null ? Missing : new PageHead(build.Name, $"A build by {build.Author} for patch {build.Patch}.");
    }

    private async Task<PageHead> ResolveNewsAsync(string slug, CancellationToken cancellationToken)
    {
        NewsArticleDetails? article = await news.GetAsync(slug, null, cancellationToken);

        return article is null ? Missing : new PageHead(article.Title, article.Summary, article.ImageUrl);
    }
}
