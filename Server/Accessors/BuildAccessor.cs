using System.Linq.Expressions;
using Microsoft.EntityFrameworkCore;
using Tower.Server.Enums;
using Tower.Server.Models.Builds;
using Tower.Server.Models.Entities;
using Tower.Server.Models.Requests;
using Tower.Server.Models.Responses;
using Tower.Server.Utilities;
using Tower.Server.Utilities.Cache;
using Tower.Server.Utilities.Extensions;

namespace Tower.Server.Accessors;

public class BuildAccessor(TowerDbContext db, GameDataCache cache, ContentCache contentCache, TimeProvider time) : RankedSortingAccessor<Build>(time)
{
    /// <summary>The Id of the build with the slug, ignoring case. Null when there's no such build.</summary>
    public async Task<int?> FindIdAsync(string slug, CancellationToken cancellationToken)
    {
        string lowered = slug.ToLowerInvariant();
        return await db.Builds.AsNoTracking()
            .Where(build => build.Slug.ToLower() == lowered)
            .Select(build => (int?)build.Id)
            .SingleOrDefaultAsync(cancellationToken);
    }

    /// <summary>Null when there's no such build. The user is null when no one is signed in.</summary>
    public async Task<BuildDetails?> GetAsync(int id, CurrentUser? user, CancellationToken cancellationToken)
    {
        BuildRow? build = contentCache.Builds.Get(id);
        if (build is null)
        {
            build = await db.Builds.AsNoTracking()
                .Where(build => build.Id == id)
                .SelectRows()
                .SingleOrDefaultAsync(cancellationToken);
            if (build is null)
            {
                return null;
            }

            contentCache.Builds.Set(build.Id, build);
        }

        GameData game = await cache.GetAsync(cancellationToken);
        return build.ToDetails(game.Timeline, user is not null && user.CanManage(build.AuthorId));
    }

    /// <summary>One page of the builds that pass the filters, in the sort's order.</summary>
    public async Task<PagedResults<BuildSummary>> GetPageAsync(BuildFilters filters, Sort sort, int page, int pageSize, CancellationToken cancellationToken)
    {
        // Trending and Top are the sorts that are costly, and a search is too varied to be worth holding.
        bool isCacheable = page == 1 && filters.Search is null && sort is Sort.Trending or Sort.Top;
        // A cached page ranks as of the start of its slot, so replicas that fill it at different times in the slot agree.
        DateTimeOffset asOf = isCacheable ? contentCache.BuildPages.Slot() : Time.GetUtcNow();
        BuildPageKey pageKey = BuildPageKey.From(filters, sort, pageSize);
        PagedResults<BuildRow>? results = isCacheable ? contentCache.BuildPages.Get(asOf, pageKey) : null;
        if (results is null)
        {
            results = await QueryPageAsync(filters, sort, page, pageSize, asOf, cancellationToken);
            if (isCacheable)
            {
                contentCache.BuildPages.Set(asOf, pageKey, results);
            }
        }

        // The rows are cached as saved, as the summaries depend on the game data.
        GameData game = await cache.GetAsync(cancellationToken);
        return new PagedResults<BuildSummary>(results.Items.Select(row => row.ToSummary(game.Timeline)).ToList(), results.Total);
    }

    private async Task<PagedResults<BuildRow>> QueryPageAsync(BuildFilters filters, Sort sort, int page, int pageSize, DateTimeOffset asOf, CancellationToken cancellationToken)
    {
        IQueryable<Build> builds = db.Builds.AsNoTracking();
        if (filters.Search is not null)
        {
            string pattern = filters.Search.ToLikePattern();
            builds = builds.Where(build => EF.Functions.ILike(build.Name, pattern, StringExtensions.LikeEscape));
        }

        foreach (Tag tag in filters.Tags.Distinct())
        {
            builds = builds.Where(build => build.Tags.Any(buildTag => buildTag.Tag == tag));
        }

        // The slugs become item ids first, so the builds' indexed item columns can answer the filter.
        if (filters.EternalSlug is not null)
        {
            List<int> itemIds = await db.Items.AsNoTracking()
                .Where(item => item.Eternal!.Slug == filters.EternalSlug)
                .Select(item => item.Id)
                .ToListAsync(cancellationToken);
            builds = builds.WhereUsesAnyItem(itemIds);
        }

        if (filters.ItemSlug is not null)
        {
            List<int> itemIds = await db.Items.AsNoTracking()
                .Where(item => item.Slug == filters.ItemSlug)
                .Select(item => item.Id)
                .ToListAsync(cancellationToken);
            builds = builds.WhereUsesAnyItem(itemIds);
        }

        if (filters.Author is not null)
        {
            string lowered = filters.Author.ToLowerInvariant();
            builds = builds.Where(build => build.Author.Username!.ToLower() == lowered);
        }

        int total = await builds.CountAsync(cancellationToken);
        List<BuildRow> rows = await Sorted(builds, sort, asOf)
            .Skip(Paging.Offset(page, pageSize))
            .Take(pageSize)
            .SelectRows()
            .ToListAsync(cancellationToken);
        return new PagedResults<BuildRow>(rows, total);
    }

    /// <summary>Builds whose name contains the text, ignoring case, newest first.</summary>
    public async Task<List<SearchResult>> SearchAsync(string text, int take, CancellationToken cancellationToken)
    {
        string pattern = text.ToLikePattern();

        return await db.Builds.AsNoTracking()
            .Where(build => EF.Functions.ILike(build.Name, pattern, StringExtensions.LikeEscape))
            .OrderByDescending(build => build.PublishedAt)
            .ThenByDescending(build => build.Id)
            .Take(take)
            .Select(build => new SearchResult(SearchResultKind.Build, build.Name, build.Slug))
            .ToListAsync(cancellationToken);
    }

    /// <summary>Used to feed the sitemap.</summary>
    public async Task<List<string>> GetSlugsAsync(CancellationToken cancellationToken)
    {
        return await db.Builds.AsNoTracking()
            .OrderBy(build => build.Id)
            .Select(build => build.Slug)
            .ToListAsync(cancellationToken);
    }

    /// <summary>Null when there's no such build.</summary>
    public async Task<int?> GetAuthorIdAsync(int id, CancellationToken cancellationToken)
    {
        return await db.Builds.AsNoTracking()
            .Where(build => build.Id == id)
            .Select(build => (int?)build.AuthorId)
            .SingleOrDefaultAsync(cancellationToken);
    }

    /// <summary>Publishes the build now, locked to the patch, and returns its Id.</summary>
    public async Task<int> CreateAsync(BuildRequest request, BuildItems items, int patchId, int authorId, CancellationToken cancellationToken)
    {
        string name = request.Name.Trim();
        Build build = await db.AddWithClaimedSlugAsync(
            async token => new Build
            {
                Slug = Slugs.Claim(name, await db.Builds.GetTakenSlugsAsync(name, BuildExtensions.FallbackSlug, BuildExtensions.ReservedSlugs, token), BuildExtensions.FallbackSlug),
                AuthorId = authorId,
                PatchId = patchId,
                Name = name,
                Summary = request.Summary.Trim(),
                CrownId = items.Crown,
                AmuletId = items.Amulet,
                FirstWeaponId = items.FirstWeapon,
                SecondWeaponId = items.SecondWeapon,
                AnchorId = items.Anchor,
                ConsumableId = items.Consumable,
                PublishedAt = Time.GetUtcNow(),
                Tags = TagsOf(request).Select(tag => new BuildTag { Tag = tag }).ToList(),
            },
            cancellationToken);
        return build.Id;
    }

    /// <summary>Replaces the build's contents and locks it to the patch. Returns false when there's no such build.</summary>
    public async Task<bool> UpdateAsync(int id, BuildRequest request, BuildItems items, int patchId, CancellationToken cancellationToken)
    {
        Build? build = await db.Builds.Include(build => build.Tags).SingleOrDefaultAsync(build => build.Id == id, cancellationToken);
        if (build is null)
        {
            return false;
        }

        List<Tag> tags = TagsOf(request);
        build.PatchId = patchId;
        build.Name = request.Name.Trim();
        build.Summary = request.Summary.Trim();
        build.CrownId = items.Crown;
        build.AmuletId = items.Amulet;
        build.FirstWeaponId = items.FirstWeapon;
        build.SecondWeaponId = items.SecondWeapon;
        build.AnchorId = items.Anchor;
        build.ConsumableId = items.Consumable;
        build.UpdatedAt = Time.GetUtcNow();
        // Only the tags that changed are removed or added, as a removed tag and a new one with the same key can't both be tracked.
        build.Tags.RemoveAll(tag => !tags.Contains(tag.Tag));
        List<BuildTag> added = tags.Where(tag => build.Tags.All(existing => existing.Tag != tag)).Select(tag => new BuildTag { Tag = tag }).ToList();
        build.Tags.AddRange(added);
        await db.SaveChangesAsync(cancellationToken);
        contentCache.RemoveBuild(id);
        return true;
    }

    public async Task DeleteAsync(int id, CancellationToken cancellationToken)
    {
        await db.Builds.Where(build => build.Id == id).ExecuteDeleteAsync(cancellationToken);
        contentCache.RemoveBuild(id);
    }

    private static List<Tag> TagsOf(BuildRequest request)
    {
        return (request.Tags ?? []).Distinct().ToList();
    }

    protected override Expression<Func<Build, int>> RatingCount
    {
        get
        {
            return build => db.BuildRatings.Count(rating => rating.BuildId == build.Id);
        }
    }

    protected override Expression<Func<Build, double>> AverageRating
    {
        get
        {
            return build => db.BuildRatings.Where(rating => rating.BuildId == build.Id).Average(rating => (double?)rating.Value) ?? 0;
        }
    }

    protected override Expression<Func<Build, int>> RecentActivity(DateTimeOffset since)
    {
        return build => db.BuildRatings.Count(rating => rating.BuildId == build.Id && rating.RatedAt >= since)
            + db.BuildComments.Count(comment => comment.BuildId == build.Id && comment.PublishedAt >= since);
    }
}
