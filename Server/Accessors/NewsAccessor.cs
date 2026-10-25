using System.Linq.Expressions;
using Microsoft.EntityFrameworkCore;
using Tower.Server.Enums;
using Tower.Server.Models.Entities;
using Tower.Server.Models.Responses;
using Tower.Server.Utilities;
using Tower.Server.Utilities.Cache;
using Tower.Server.Utilities.Extensions;

namespace Tower.Server.Accessors;

public class NewsAccessor(TowerDbContext db, NewsCache newsCache, TimeProvider time) : SortingAccessor<NewsArticle>(time)
{
    /// <summary>
    /// One page of the news, in the sort's order, after bringing in Steam's new announcements when it's time to check. The search
    /// keeps articles whose title contains it, ignoring case, and the category keeps only that category. Either can be null.
    /// </summary>
    public async Task<PagedResults<NewsArticleSummary>> GetPageAsync(string? search, NewsCategory? category, Sort sort, int page, int pageSize, CancellationToken cancellationToken)
    {
        await newsCache.WaitForCheckAsync(cancellationToken);

        IQueryable<NewsArticle> articles = db.NewsArticles.AsNoTracking();
        if (search is not null)
        {
            string pattern = search.ToLikePattern();
            articles = articles.Where(article => EF.Functions.ILike(article.Title, pattern, StringExtensions.LikeEscape));
        }

        if (category is not null)
        {
            articles = articles.Where(article => article.Category == category.Value);
        }

        int total = await articles.CountAsync(cancellationToken);
        int skip = (int)Math.Min((long)(page - 1) * pageSize, int.MaxValue);
        List<NewsArticleSummary> items = await Sorted(articles, sort)
            .Skip(skip)
            .Take(pageSize)
            .Select(article => new NewsArticleSummary(article.Slug, article.Category, article.Title, article.Summary, article.Author.Username!, article.PublishedAt, article.ImageUrl, ReadingTime.Minutes(article.Body)))
            .ToListAsync(cancellationToken);
        return new PagedResults<NewsArticleSummary>(items, total);
    }

    /// <summary>Articles whose title contains the text, ignoring case, newest first. Navbar search never waits on a cold cache, so it skips the Steam check; the news pages do it.</summary>
    public async Task<List<SearchResult>> SearchAsync(string text, int take, CancellationToken cancellationToken)
    {
        string pattern = text.ToLikePattern();

        return await db.NewsArticles.AsNoTracking()
            .Where(article => EF.Functions.ILike(article.Title, pattern, StringExtensions.LikeEscape))
            .OrderByDescending(article => article.PublishedAt)
            .ThenByDescending(article => article.Id)
            .Take(take)
            .Select(article => new SearchResult(SearchResultKind.News, article.Title, article.Slug, null))
            .ToListAsync(cancellationToken);
    }

    /// <summary>Null when there's no such article.</summary>
    public async Task<NewsArticleDetails?> GetAsync(string slug, CancellationToken cancellationToken)
    {
        NewsArticleDetails? cached = newsCache.GetArticle(slug);
        if (cached is not null)
        {
            return cached;
        }

        string lowered = slug.ToLowerInvariant();
        NewsArticleDetails? details = await db.NewsArticles.AsNoTracking()
            .Where(article => article.Slug.ToLower() == lowered)
            .Select(article => new NewsArticleDetails(article.Id, article.Slug, article.Category, article.Title, article.Summary, article.Author.Username!, article.PublishedAt, article.ImageUrl, article.Body))
            .SingleOrDefaultAsync(cancellationToken);
        if (details is not null)
        {
            newsCache.SetArticle(details);
        }

        return details;
    }

    /// <summary>Used to feed the sitemap.</summary>
    public async Task<List<string>> GetSlugsAsync(CancellationToken cancellationToken)
    {
        return await db.NewsArticles.AsNoTracking()
            .OrderBy(article => article.Id)
            .Select(article => article.Slug)
            .ToListAsync(cancellationToken);
    }

    /// <summary>News has no ratings, so trending counts only comments, and Top is newest first like the rest.</summary>
    protected override Expression<Func<NewsArticle, int>> RecentActivity(DateTimeOffset since)
    {
        return article => db.NewsComments.Count(comment => comment.NewsArticleId == article.Id && comment.PublishedAt >= since);
    }
}
