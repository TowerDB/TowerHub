using System.Linq.Expressions;
using Microsoft.EntityFrameworkCore;
using Tower.Server.Enums;
using Tower.Server.Models.Entities;
using Tower.Server.Models.Guides;
using Tower.Server.Models.Requests;
using Tower.Server.Models.Responses;
using Tower.Server.Utilities;
using Tower.Server.Utilities.Cache;
using Tower.Server.Utilities.Extensions;

namespace Tower.Server.Accessors;

public class GuideAccessor(TowerDbContext db, GuideCache guideCache, TimeProvider time) : RankedSortingAccessor<Guide>(time)
{
    /// <summary>One page of the published guides that pass the filters, in the sort's order.</summary>
    public async Task<PagedResults<GuideSummary>> GetPageAsync(GuideFilters filters, Sort sort, int page, int pageSize, CancellationToken cancellationToken)
    {
        IQueryable<Guide> guides = db.Guides.AsNoTracking().Where(guide => guide.IsPublished);
        if (filters.Search is not null)
        {
            string pattern = filters.Search.ToLikePattern();
            guides = guides.Where(guide => EF.Functions.ILike(guide.Title, pattern, StringExtensions.LikeEscape));
        }

        if (filters.Category is not null)
        {
            guides = guides.Where(guide => guide.Category == filters.Category);
        }

        if (filters.Author is not null)
        {
            string lowered = filters.Author.ToLowerInvariant();
            guides = guides.Where(guide => guide.Author.Username!.ToLower() == lowered);
        }

        int total = await guides.CountAsync(cancellationToken);
        int skip = (int)Math.Min((long)(page - 1) * pageSize, int.MaxValue);
        List<GuideSummary> items = await Sorted(guides, sort)
            .Skip(skip)
            .Take(pageSize)
            .SelectSummaries()
            .ToListAsync(cancellationToken);
        return new PagedResults<GuideSummary>(items, total);
    }

    /// <summary>The user's drafts, most recently saved first.</summary>
    public async Task<List<GuideSummary>> GetDraftsAsync(int authorId, CancellationToken cancellationToken)
    {
        return await db.Guides.AsNoTracking()
            .Where(guide => guide.AuthorId == authorId && !guide.IsPublished)
            .OrderByDescending(guide => guide.UpdatedAt ?? guide.PublishedAt)
            .ThenByDescending(guide => guide.Id)
            .SelectSummaries()
            .ToListAsync(cancellationToken);
    }

    /// <summary>The guide with the slug, ignoring case. Null when there's no such guide, or it's a draft the user can't edit. The user is null when no one is signed in.</summary>
    public async Task<GuideDetails?> GetAsync(string slug, CurrentUser? user, CancellationToken cancellationToken)
    {
        string lowered = slug.ToLowerInvariant();
        GuideDetails? guide = guideCache.Get(slug);
        if (guide is null)
        {
            guide = await db.Guides.AsNoTracking()
                .Where(guide => guide.Slug.ToLower() == lowered)
                .SelectDetails()
                .SingleOrDefaultAsync(cancellationToken);
            if (guide is null)
            {
                return null;
            }

            guideCache.Set(guide);
        }

        GuideOwner owner = new(guide.AuthorId, guide.Category, guide.IsPublished);
        bool canEdit = user is not null && user.CanEditGuide(owner);
        if (!guide.IsPublished && !canEdit)
        {
            return null;
        }

        return guide with { CanEdit = canEdit, CanDelete = user is not null && user.CanDeleteGuide(owner) };
    }

    /// <summary>Published guides whose title contains the text, ignoring case, newest first.</summary>
    public async Task<List<SearchResult>> SearchAsync(string text, int take, CancellationToken cancellationToken)
    {
        string pattern = text.ToLikePattern();

        return await db.Guides.AsNoTracking()
            .Where(guide => guide.IsPublished)
            .Where(guide => EF.Functions.ILike(guide.Title, pattern, StringExtensions.LikeEscape))
            .OrderByDescending(guide => guide.PublishedAt)
            .ThenByDescending(guide => guide.Id)
            .Take(take)
            .Select(guide => new SearchResult(SearchResultKind.Guide, guide.Title, guide.Slug))
            .ToListAsync(cancellationToken);
    }

    /// <summary>Used to feed the sitemap.</summary>
    public async Task<List<string>> GetSlugsAsync(CancellationToken cancellationToken)
    {
        return await db.Guides.AsNoTracking()
            .Where(guide => guide.IsPublished)
            .OrderBy(guide => guide.Id)
            .Select(guide => guide.Slug)
            .ToListAsync(cancellationToken);
    }

    /// <summary>Null when there's no such guide.</summary>
    public async Task<GuideOwner?> GetOwnerAsync(string slug, CancellationToken cancellationToken)
    {
        string lowered = slug.ToLowerInvariant();
        return await db.Guides.AsNoTracking()
            .Where(guide => guide.Slug.ToLower() == lowered)
            .Select(guide => new GuideOwner(guide.AuthorId, guide.Category, guide.IsPublished))
            .SingleOrDefaultAsync(cancellationToken);
    }

    /// <summary>Saves a new guide, as a draft or published now, and returns its slug.</summary>
    public async Task<string> CreateAsync(GuideContents contents, GuideCategory category, int authorId, bool isPublished, CancellationToken cancellationToken)
    {
        HashSet<string> slugs = await db.Guides.GetTakenSlugsAsync(contents.Title, GuideExtensions.FallbackSlug, GuideExtensions.ReservedSlugs, cancellationToken);
        Guide guide = new()
        {
            Slug = Slugs.Claim(contents.Title, slugs, GuideExtensions.FallbackSlug),
            AuthorId = authorId,
            Category = category,
            Title = contents.Title,
            Summary = contents.Summary,
            Body = contents.Body,
            IsPublished = isPublished,
            PublishedAt = Time.GetUtcNow(),
        };
        db.Guides.Add(guide);
        await db.SaveChangesAsync(cancellationToken);
        return guide.Slug;
    }

    /// <summary>Replaces a guide's or draft's contents. It stays as it is otherwise.</summary>
    public async Task UpdateAsync(string slug, GuideContents contents, CancellationToken cancellationToken)
    {
        DateTimeOffset now = Time.GetUtcNow();
        string lowered = slug.ToLowerInvariant();

        await db.Guides.Where(guide => guide.Slug.ToLower() == lowered)
            .ExecuteUpdateAsync(
                setters => setters
                    .SetProperty(guide => guide.Title, contents.Title)
                    .SetProperty(guide => guide.Summary, contents.Summary)
                    .SetProperty(guide => guide.Body, contents.Body)
                    .SetProperty(guide => guide.UpdatedAt, now),
                cancellationToken);
        guideCache.Remove(slug);
    }

    /// <summary>Publishes a draft now, with these contents. It counts as new, so it hasn't been edited.</summary>
    public async Task PublishAsync(string slug, GuideContents contents, CancellationToken cancellationToken)
    {
        DateTimeOffset now = Time.GetUtcNow();
        string lowered = slug.ToLowerInvariant();

        await db.Guides.Where(guide => guide.Slug.ToLower() == lowered)
            .ExecuteUpdateAsync(
                setters => setters
                    .SetProperty(guide => guide.Title, contents.Title)
                    .SetProperty(guide => guide.Summary, contents.Summary)
                    .SetProperty(guide => guide.Body, contents.Body)
                    .SetProperty(guide => guide.IsPublished, true)
                    .SetProperty(guide => guide.PublishedAt, now)
                    .SetProperty(guide => guide.UpdatedAt, (DateTimeOffset?)null),
                cancellationToken);
        guideCache.Remove(slug);
    }

    public async Task DeleteAsync(string slug, CancellationToken cancellationToken)
    {
        string lowered = slug.ToLowerInvariant();
        await db.Guides.Where(guide => guide.Slug.ToLower() == lowered).ExecuteDeleteAsync(cancellationToken);
        guideCache.Remove(slug);
    }

    protected override Expression<Func<Guide, int>> RatingCount
    {
        get
        {
            return guide => db.GuideRatings.Count(rating => rating.GuideId == guide.Id);
        }
    }

    protected override Expression<Func<Guide, double>> AverageRating
    {
        get
        {
            return guide => db.GuideRatings.Where(rating => rating.GuideId == guide.Id).Average(rating => (double?)rating.Value) ?? 0;
        }
    }

    protected override Expression<Func<Guide, int>> RecentActivity(DateTimeOffset since)
    {
        return guide => db.GuideRatings.Count(rating => rating.GuideId == guide.Id && rating.RatedAt >= since)
            + db.GuideComments.Count(comment => comment.GuideId == guide.Id && comment.PublishedAt >= since);
    }
}
