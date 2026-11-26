using Microsoft.EntityFrameworkCore;
using Tower.Server.Models.Clips;
using Tower.Server.Models.Entities;
using Tower.Server.Models.Responses;
using Tower.Server.Utilities;
using Tower.Server.Utilities.Cache;
using Tower.Server.Utilities.Extensions;

namespace Tower.Server.Accessors;

/// <summary>
/// Clip of the Week. Clips submitted this week are voted on next week, and the most liked is featured the week after. See
/// <see cref="ClipWeek"/> for when a week turns over.
/// </summary>
public class ClipAccessor(TowerDbContext db, ClipCache clipCache, TimeProvider time)
{
    /// <summary>How many clips of the round that closed the standings list.</summary>
    public const int StandingsSize = 10;

    // Its row in "Badges".
    private const int WinnerBadgeId = 4;

    /// <summary>The week taking submissions.</summary>
    public DateOnly GetCurrentWeek()
    {
        return ClipWeek.Current(time.GetUtcNow());
    }

    /// <summary>The week whose clips are being voted on.</summary>
    public DateOnly GetRoundWeek()
    {
        return ClipWeek.Before(GetCurrentWeek());
    }

    /// <summary>
    /// Last week's winner: the most liked clip of the round that closed, which is the first of its standings. Null when none
    /// of them got a like.
    /// </summary>
    public async Task<ClipSummary?> GetFeaturedAsync(CancellationToken cancellationToken)
    {
        List<ClipStanding> standings = await GetPreviousStandingsAsync(cancellationToken);
        ClipStanding? winner = standings.FirstOrDefault();
        if (winner is null || winner.Likes == 0)
        {
            return null;
        }

        return new ClipSummary(winner.Id, winner.Title, winner.Platform, winner.VideoId, winner.SubmitterId, winner.Submitter, winner.SubmitterBadge);
    }

    /// <summary>The top of the round that closed last week, most liked first.</summary>
    public async Task<List<ClipStanding>> GetPreviousStandingsAsync(CancellationToken cancellationToken)
    {
        DateOnly closedWeek = ClipWeek.Before(GetRoundWeek());
        List<ClipStanding>? cached = clipCache.GetPreviousStandings(closedWeek);
        if (cached is not null)
        {
            return cached;
        }

        List<ClipStanding> standings = await db.Clips.AsNoTracking()
            .Where(clip => clip.Week == closedWeek)
            .OrderByLikes()
            .Take(StandingsSize)
            .Select(clip => new ClipStanding(
                clip.Id,
                clip.Title,
                clip.Platform,
                clip.VideoId,
                clip.SubmitterId,
                clip.Submitter.Username!,
                clip.Submitter.DisplayedBadge.ToSummary(),
                clip.Ratings.Count(rating => rating.IsLiked)))
            .ToListAsync(cancellationToken);

        // With no background job, the first read of a closed round's standings is what awards its winner.
        ClipStanding? winner = standings.FirstOrDefault();
        if (winner is not null && winner.Likes > 0)
        {
            await AwardWinnerBadgeAsync(winner.SubmitterId, cancellationToken);
        }

        clipCache.SetPreviousStandings(closedWeek, standings);
        return standings;
    }

    /// <summary>This week's round. The user is null when no one is signed in, who queues every clip.</summary>
    public async Task<ClipQueue> GetQueueAsync(int? userId, CancellationToken cancellationToken)
    {
        DateOnly week = GetRoundWeek();
        IQueryable<Clip> currentRound = db.Clips.AsNoTracking().Where(clip => clip.Week == week);
        int clipCount = await currentRound.CountAsync(cancellationToken);

        IQueryable<Clip> unrated = currentRound;
        if (userId is not null)
        {
            int id = userId.Value;
            unrated = currentRound.Where(clip => clip.SubmitterId != id
                && !clip.Ratings.Any(rating => rating.UserId == id)
                && !db.ClipReports.Any(report => report.ClipId == clip.Id && report.ReporterId == id));
        }

        // Shuffled, so the first submitted isn't the first everyone watches.
        ClipSummary[] queue = await unrated.SelectSummaries().ToArrayAsync(cancellationToken);
        Random.Shared.Shuffle(queue);
        return new ClipQueue(ClipWeek.EndOf(GetCurrentWeek()), clipCount, [.. queue]);
    }

    /// <summary>The user's clip for this week. Null until they submit one.</summary>
    public async Task<ClipSummary?> GetSubmissionAsync(int userId, CancellationToken cancellationToken)
    {
        DateOnly week = GetCurrentWeek();
        return await db.Clips.AsNoTracking()
            .Where(clip => clip.SubmitterId == userId && clip.Week == week)
            .SelectSummaries()
            .SingleOrDefaultAsync(cancellationToken);
    }

    /// <summary>
    /// Submits the clip for this week, replacing the user's earlier one, and returns its Id. Null when the video is already
    /// another clip, from any week and by anyone, the user's own included.
    /// </summary>
    public async Task<int?> SubmitAsync(int userId, string title, ClipVideo video, CancellationToken cancellationToken)
    {
        try
        {
            return await SaveSubmissionAsync(userId, title, video, cancellationToken);
        }
        catch (DbUpdateException exception) when (exception.IsUniqueViolation())
        {
            // Either the user's other request saved a clip first, which this one replaces, or someone else's took the video,
            // which this one now finds.
            db.ChangeTracker.Clear();
            return await SaveSubmissionAsync(userId, title, video, cancellationToken);
        }
    }

    /// <summary>Null when there's no such clip.</summary>
    public async Task<ClipOwner?> GetOwnerAsync(int id, CancellationToken cancellationToken)
    {
        return await db.Clips.AsNoTracking()
            .Where(clip => clip.Id == id)
            .Select(clip => new ClipOwner(clip.SubmitterId, clip.Week))
            .SingleOrDefaultAsync(cancellationToken);
    }

    /// <summary>Records the user's rating, which is final. Returns false when they had rated the clip already.</summary>
    public async Task<bool> RateAsync(int clipId, int userId, bool isLiked, CancellationToken cancellationToken)
    {
        db.ClipRatings.Add(new ClipRating { ClipId = clipId, UserId = userId, IsLiked = isLiked, RatedAt = time.GetUtcNow() });
        try
        {
            await db.SaveChangesAsync(cancellationToken);
            return true;
        }
        catch (DbUpdateException exception) when (exception.IsUniqueViolation())
        {
            db.ChangeTracker.Clear();
            return false;
        }
        catch (DbUpdateException exception) when (exception.IsForeignKeyViolation())
        {
            // The clip was deleted mid-request, which takes it out of the queue as surely as rating it.
            db.ChangeTracker.Clear();
            return true;
        }
    }

    /// <summary>Deletes the clip, which takes its ratings and reports, and frees its week for its submitter.</summary>
    public async Task DeleteAsync(int id, CancellationToken cancellationToken)
    {
        await db.Clips.Where(clip => clip.Id == id).ExecuteDeleteAsync(cancellationToken);
        clipCache.Invalidate();
    }

    // A winner keeps the badge for good, so one who has it already is left as they are.
    private async Task AwardWinnerBadgeAsync(int userId, CancellationToken cancellationToken)
    {
        bool hasBadge = await db.UserBadges.AnyAsync(earned => earned.UserId == userId && earned.BadgeId == WinnerBadgeId, cancellationToken);
        if (hasBadge)
        {
            return;
        }

        db.UserBadges.Add(new UserBadge { UserId = userId, BadgeId = WinnerBadgeId });
        try
        {
            await db.SaveChangesAsync(cancellationToken);
        }
        catch (DbUpdateException exception) when (exception.IsUniqueViolation())
        {
            // Another request awarded it first.
            db.ChangeTracker.Clear();
        }
    }

    private async Task<int?> SaveSubmissionAsync(int userId, string title, ClipVideo video, CancellationToken cancellationToken)
    {
        DateOnly week = GetCurrentWeek();
        Clip? clip = await db.Clips.SingleOrDefaultAsync(existing => existing.SubmitterId == userId && existing.Week == week, cancellationToken);
        // Identity Ids start at 1, so 0 is no clip.
        int replacingId = clip?.Id ?? 0;
        bool isTaken = await db.Clips.AnyAsync(
            existing => existing.Platform == video.Platform && existing.VideoId == video.VideoId && existing.Id != replacingId,
            cancellationToken);
        if (isTaken)
        {
            return null;
        }

        if (clip is null)
        {
            clip = new Clip { SubmitterId = userId, Title = title, Platform = video.Platform, VideoId = video.VideoId, Week = week };
            db.Clips.Add(clip);
        }
        else
        {
            clip.Title = title;
            clip.Platform = video.Platform;
            clip.VideoId = video.VideoId;
        }

        await db.SaveChangesAsync(cancellationToken);
        return clip.Id;
    }
}
