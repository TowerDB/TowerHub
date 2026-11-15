using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage;
using Tower.Server.Enums;
using Tower.Server.Models.Entities;
using Tower.Server.Models.Steam;
using Tower.Server.Utilities.Extensions;

namespace Tower.Server.Utilities.Cache;

/// <summary>
/// Imports Arkheron's announcements on Steam as news by Arkheron Official. It reads back from the newest until a page has an
/// announcement it already imported, so the first import takes them all and later ones usually read one page. Announcements
/// it reads again take any edits made on Steam, but keep their slugs.
/// </summary>
public class SteamNewsImporter(TowerDbContext db, SteamNewsClient steam, ILogger<SteamNewsImporter> logger)
{
    /// <summary>The account V1__Initial.sql adds to publish Steam's announcements.</summary>
    public const string Author = "Arkheron Official";
    public const int PageSize = 25;
    private const int SummaryLength = 300;

    /// <summary>
    /// Returns the slugs of the articles it already had and changed. Replicas import one at a time
    /// (<see cref="ImportLock"/>), so one that waited finds the announcements already imported.
    /// </summary>
    public async Task<List<string>> ImportAsync(CancellationToken cancellationToken)
    {
        List<string> changed = [];
        await using IDbContextTransaction? transaction = await ImportLock.TakeAsync(db, ImportLock.Steam, cancellationToken);
        List<SteamNewsItem> announcements = await GetRecentAnnouncementsAsync(cancellationToken);
        if (announcements.Count == 0)
        {
            return changed;
        }

        int authorId = await db.Users.Where(user => user.Username == Author).Select(user => user.Id).SingleAsync(cancellationToken);
        List<string> gids = announcements.Select(announcement => announcement.Gid).ToList();
        Dictionary<string, NewsArticle> imported = await db.NewsArticles
            .Where(article => article.SteamGid != null && gids.Contains(article.SteamGid))
            .ToDictionaryAsync(article => article.SteamGid!, cancellationToken);
        Dictionary<long, string> covers = await GetCoverImagesAsync(cancellationToken);
        // Slugs claimed in this import, which the database doesn't have yet.
        HashSet<string> claimed = [];

        // Oldest first, so of two announcements with the same title, the first keeps the plain slug.
        foreach (SteamNewsItem announcement in announcements.OrderBy(announcement => announcement.Date))
        {
            NewsCategory category = CategoryOf(announcement);
            string title = announcement.Title.Trim();
            string summary = announcement.Contents.ToSummary(SummaryLength);
            string body = announcement.Contents.ToMarkdown();
            if (imported.TryGetValue(announcement.Gid, out NewsArticle? article))
            {
                article.Category = category;
                article.Title = title;
                article.Summary = summary;
                article.Body = body;
                article.ImageUrl = covers.GetValueOrDefault(announcement.Date) ?? article.ImageUrl;
                if (db.Entry(article).State == EntityState.Modified)
                {
                    changed.Add(article.Slug);
                }
            }
            else
            {
                db.NewsArticles.Add(new NewsArticle
                {
                    Slug = await ClaimSlugAsync(title, claimed, cancellationToken),
                    Category = category,
                    AuthorId = authorId,
                    Title = title,
                    Summary = summary,
                    Body = body,
                    PublishedAt = DateTimeOffset.FromUnixTimeSeconds(announcement.Date),
                    SteamGid = announcement.Gid,
                    ImageUrl = covers.GetValueOrDefault(announcement.Date),
                });
            }
        }

        // Articles imported before their cover art was, which this import didn't read again.
        List<NewsArticle> uncovered = await db.NewsArticles
            .Where(article => article.ImageUrl == null && article.SteamGid != null)
            .ToListAsync(cancellationToken);
        foreach (NewsArticle article in uncovered)
        {
            article.ImageUrl = covers.GetValueOrDefault(article.PublishedAt.ToUnixTimeSeconds());
            if (db.Entry(article).State == EntityState.Modified)
            {
                changed.Add(article.Slug);
            }
        }

        await db.SaveChangesAsync(cancellationToken);
        if (transaction is not null)
        {
            await transaction.CommitAsync(cancellationToken);
        }

        return changed;
    }

    private async Task<string> ClaimSlugAsync(string title, HashSet<string> claimed, CancellationToken cancellationToken)
    {
        HashSet<string> taken = await db.NewsArticles.GetTakenSlugsAsync(title, string.Empty, NewsArticleExtensions.ReservedSlugs, cancellationToken);
        taken.UnionWith(claimed);
        string slug = Slugs.Claim(title, taken);
        claimed.Add(slug);
        return slug;
    }

    // Cover art is a nicety, so when Steam's events page can't be read, the articles are imported without it.
    private async Task<Dictionary<long, string>> GetCoverImagesAsync(CancellationToken cancellationToken)
    {
        try
        {
            return await steam.GetCoverImagesAsync(cancellationToken);
        }
        catch (Exception exception) when (exception is HttpRequestException or TaskCanceledException or JsonException)
        {
            logger.LogWarning(exception, "Couldn't read the cover art for Steam's announcements.");
            return [];
        }
    }

    // Steam's patchnotes tag is on only a few patch notes, so the title decides the rest, such as "0.23.0b (Hotfix) Patch Notes".
    private static NewsCategory CategoryOf(SteamNewsItem announcement)
    {
        bool isPatchNotes = announcement.Tags?.Contains("patchnotes") == true
            || announcement.Title.Contains("patch notes", StringComparison.OrdinalIgnoreCase)
            || announcement.Title.Contains("hotfix", StringComparison.OrdinalIgnoreCase);
        return isPatchNotes ? NewsCategory.PatchNotes : NewsCategory.Announcement;
    }

    // Newest first, back through the first page with an announcement already imported, or to the very first announcement.
    private async Task<List<SteamNewsItem>> GetRecentAnnouncementsAsync(CancellationToken cancellationToken)
    {
        Dictionary<string, SteamNewsItem> announcements = [];
        long? endDate = null;
        while (true)
        {
            List<SteamNewsItem> page = await steam.GetAnnouncementsAsync(PageSize, endDate, cancellationToken);
            // Steam's end date includes announcements posted at it, so each page starts with the one the last page ended on.
            int added = page.Count(announcement => announcements.TryAdd(announcement.Gid, announcement));
            List<string> gids = page.Select(announcement => announcement.Gid).ToList();
            bool reachedImported = await db.NewsArticles.AnyAsync(article => article.SteamGid != null && gids.Contains(article.SteamGid), cancellationToken);
            if (reachedImported || page.Count < PageSize || added == 0)
            {
                return announcements.Values.ToList();
            }

            endDate = page.Min(announcement => announcement.Date);
        }
    }
}
