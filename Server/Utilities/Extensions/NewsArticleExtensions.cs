using Microsoft.EntityFrameworkCore;
using Tower.Server.Models.Entities;

namespace Tower.Server.Utilities.Extensions;

public static class NewsArticleExtensions
{
    /// <summary>The client's page for posting news is /news/new, which would hide an article with this slug.</summary>
    private const string PostingPageSlug = "new";

    /// <summary>Every slug in use, lowercase, along with the one the client's page for posting news takes.</summary>
    public static async Task<HashSet<string>> GetTakenSlugsAsync(this IQueryable<NewsArticle> articles, CancellationToken cancellationToken)
    {
        List<string> slugs = await articles.Select(article => article.Slug.ToLower()).ToListAsync(cancellationToken);
        return [.. slugs, PostingPageSlug];
    }
}
