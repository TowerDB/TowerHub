using System.Linq.Expressions;
using Microsoft.EntityFrameworkCore;
using Tower.Server.Enums;
using Tower.Server.Models.Entities;
using Tower.Server.Models.Requests;
using Tower.Server.Models.Responses;
using Tower.Server.Utilities;
using Tower.Server.Utilities.Cache;
using Tower.Server.Utilities.Extensions;

namespace Tower.Server.Accessors;

public class NewsAccessor(TowerDbContext db, ContentCache contentCache, SteamNewsCheck steamNews, TimeProvider time) : SortingAccessor<NewsArticle>(time)
{
    /// <summary>The account V1__Initial.sql adds to publish TowerHub's own news.</summary>
    public const string TowerHubOfficial = "TowerHub Official";

    /// <summary>
    /// One page of the news, in the sort's order, after bringing in Steam's new announcements when it's time to check. The search
    /// keeps articles whose title contains it, ignoring case, and the category keeps only that category. Either can be null.
    /// </summary>
    public async Task<PagedResults<NewsArticleSummary>> GetPageAsync(string? search, NewsCategory? category, Sort sort, int page, int pageSize, CancellationToken cancellationToken)
    {
        await steamNews.WaitAsync(cancellationToken);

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
        List<NewsArticleSummary> items = await Sorted(articles, sort, Time.GetUtcNow())
            .Skip(Paging.Offset(page, pageSize))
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
            .Select(article => new SearchResult(SearchResultKind.News, article.Title, article.Slug))
            .ToListAsync(cancellationToken);
    }

    /// <summary>Null when there's no such article. The user is null when no one is signed in.</summary>
    public async Task<NewsArticleDetails?> GetAsync(string slug, CurrentUser? user, CancellationToken cancellationToken)
    {
        NewsArticleDetails? details = contentCache.Articles.Get(slug);
        if (details is null)
        {
            string lowered = slug.ToLowerInvariant();
            details = await db.NewsArticles.AsNoTracking()
                .Where(article => article.Slug.ToLower() == lowered)
                .Select(article => new NewsArticleDetails(article.Id, article.Slug, article.Category, article.Title, article.Summary, article.Author.Username!, article.PublishedAt, article.ImageUrl, article.Body, false))
                .SingleOrDefaultAsync(cancellationToken);
            if (details is null)
            {
                return null;
            }

            contentCache.Articles.Set(details.Slug, details);
        }

        // IsTowerHubArticleAsync says the same.
        bool isTowerHubArticle = details.Author == TowerHubOfficial;
        return details with { CanEdit = user is not null && user.IsAdmin() && isTowerHubArticle };
    }

    /// <summary>
    /// Whether the article exists and is TowerHub's own, which admins can edit and delete. Steam's announcements stay as Steam
    /// has them, as the next import would undo an edit.
    /// </summary>
    public async Task<bool> IsTowerHubArticleAsync(int id, CancellationToken cancellationToken)
    {
        return await db.NewsArticles.AsNoTracking()
            .AnyAsync(article => article.Id == id && article.Author.Username == TowerHubOfficial, cancellationToken);
    }

    /// <summary>Publishes the article now as TowerHub's own news, by TowerHub Official whoever wrote it, and returns its slug.</summary>
    public async Task<string> CreateAsync(ArticleRequest request, CancellationToken cancellationToken)
    {
        string title = request.Title.Trim();
        int authorId = await db.Users.Where(user => user.Username == TowerHubOfficial).Select(user => user.Id).SingleAsync(cancellationToken);
        NewsArticle article = await db.AddWithClaimedSlugAsync(
            async token => new NewsArticle
            {
                Slug = Slugs.Claim(title, await db.NewsArticles.GetTakenSlugsAsync(title, string.Empty, NewsArticleExtensions.ReservedSlugs, token)),
                Category = NewsCategory.News,
                AuthorId = authorId,
                Title = title,
                Summary = request.Summary.Trim(),
                Body = request.Body.Trim(),
                PublishedAt = Time.GetUtcNow(),
            },
            cancellationToken);
        return article.Slug;
    }

    /// <summary>
    /// Replaces the article's contents and returns its slug, which stays the same so links to it keep working. Its author and
    /// publish date stay the same too. Null when there's no such article.
    /// </summary>
    public async Task<string?> UpdateAsync(int id, ArticleRequest request, CancellationToken cancellationToken)
    {
        NewsArticle? article = await db.NewsArticles.SingleOrDefaultAsync(existing => existing.Id == id, cancellationToken);
        if (article is null)
        {
            return null;
        }

        article.Title = request.Title.Trim();
        article.Summary = request.Summary.Trim();
        article.Body = request.Body.Trim();
        await db.SaveChangesAsync(cancellationToken);
        contentCache.RemoveArticle(article.Slug);
        return article.Slug;
    }

    /// <summary>Deletes the article and, with it, its comments.</summary>
    public async Task DeleteAsync(int id, CancellationToken cancellationToken)
    {
        NewsArticle? article = await db.NewsArticles.SingleOrDefaultAsync(existing => existing.Id == id, cancellationToken);
        if (article is null)
        {
            return;
        }

        db.NewsArticles.Remove(article);
        await db.SaveChangesAsync(cancellationToken);
        contentCache.RemoveArticle(article.Slug);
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
