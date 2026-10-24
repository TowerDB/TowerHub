using Microsoft.EntityFrameworkCore;
using Tower.Server.Enums;
using Tower.Server.Models.Entities;
using Tower.Server.Models.Requests;
using Tower.Server.Models.Responses;
using Tower.Server.Utilities;
using Tower.Server.Utilities.Cache;
using Tower.Server.Utilities.Extensions;

namespace Tower.Server.Accessors;

public class GuideAccessor(TowerDbContext db, GuideCache guideCache, GameDataCache gameCache, TimeProvider time)
{
    /// <summary>The newest guides first.</summary>
    public async Task<List<GuideSummary>> GetLatestAsync(int take, CancellationToken cancellationToken)
    {
        return await db.Guides.AsNoTracking()
            .OrderByDescending(guide => guide.PublishedAt)
            .ThenByDescending(guide => guide.Id)
            .Take(take)
            .SelectSummaries()
            .ToListAsync(cancellationToken);
    }

    /// <summary>The user is null when no one is signed in.</summary>
    public async Task<GuideDetails?> GetAsync(int id, CurrentUser? user, CancellationToken cancellationToken)
    {
        GuideDetails? guide = guideCache.Get(id);
        if (guide is null)
        {
            guide = await db.Guides.AsNoTracking()
                .Where(guide => guide.Id == id)
                .SelectDetails(null)
                .SingleOrDefaultAsync(cancellationToken);
            if (guide is null)
            {
                return null;
            }

            guideCache.Set(guide);
        }

        return guide with { CanEdit = user is not null && user.CanEdit(guide.AuthorId) };
    }

    /// <summary>Guides whose title contains the text or whose eternal's name starts with it, ignoring case, newest first.</summary>
    public async Task<List<SearchResult>> SearchAsync(string text, int take, CancellationToken cancellationToken)
    {
        string pattern = text.ToLikePattern();
        // Eternal names are matched in memory, which spares the query a join through the latest versions.
        GameData game = await gameCache.GetAsync(cancellationToken, bypassCheck: true);
        List<string> eternalSlugs = game.Eternals
            .Where(eternal => eternal.Name.StartsWith(text, StringComparison.OrdinalIgnoreCase))
            .Select(eternal => eternal.Slug)
            .ToList();

        return await db.Guides.AsNoTracking()
            .Where(guide => EF.Functions.ILike(guide.Title, pattern, StringExtensions.LikeEscape)
                || (guide.Eternal != null && eternalSlugs.Contains(guide.Eternal.Slug)))
            .OrderByDescending(guide => guide.PublishedAt)
            .ThenByDescending(guide => guide.Id)
            .Take(take)
            .Select(guide => new SearchResult(
                SearchResultKind.Guide,
                guide.Title,
                guide.Eternal == null ? null : guide.Eternal.Slug,
                guide.Id))
            .ToListAsync(cancellationToken);
    }

    /// <summary>Used to feed the sitemap.</summary>
    public async Task<List<int>> GetIdsAsync(CancellationToken cancellationToken)
    {
        return await db.Guides.AsNoTracking()
            .OrderBy(guide => guide.Id)
            .Select(guide => guide.Id)
            .ToListAsync(cancellationToken);
    }

    /// <summary>Null when there's no such guide.</summary>
    public async Task<int?> GetAuthorIdAsync(int id, CancellationToken cancellationToken)
    {
        return await db.Guides.AsNoTracking()
            .Where(guide => guide.Id == id)
            .Select(guide => (int?)guide.AuthorId)
            .SingleOrDefaultAsync(cancellationToken);
    }

    /// <summary>Publishes the guide now and returns its Id. The eternal is null for a general guide.</summary>
    public async Task<int> CreateAsync(GuideRequest request, int? eternalId, int authorId, CancellationToken cancellationToken)
    {
        Guide guide = new()
        {
            EternalId = eternalId,
            AuthorId = authorId,
            Title = request.Title.Trim(),
            Summary = request.Summary.Trim(),
            Body = request.Body.Trim(),
            PublishedAt = time.GetUtcNow(),
        };
        db.Guides.Add(guide);
        await db.SaveChangesAsync(cancellationToken);
        return guide.Id;
    }

    public async Task UpdateAsync(int id, GuideRequest request, int? eternalId, CancellationToken cancellationToken)
    {
        string title = request.Title.Trim();
        string summary = request.Summary.Trim();
        string body = request.Body.Trim();
        DateTimeOffset now = time.GetUtcNow();

        await db.Guides.Where(guide => guide.Id == id)
            .ExecuteUpdateAsync(
                setters => setters
                    .SetProperty(guide => guide.EternalId, eternalId)
                    .SetProperty(guide => guide.Title, title)
                    .SetProperty(guide => guide.Summary, summary)
                    .SetProperty(guide => guide.Body, body)
                    .SetProperty(guide => guide.UpdatedAt, now),
                cancellationToken);
        guideCache.Remove(id);
    }

    public async Task DeleteAsync(int id, CancellationToken cancellationToken)
    {
        await db.Guides.Where(guide => guide.Id == id).ExecuteDeleteAsync(cancellationToken);
        guideCache.Remove(id);
    }
}
