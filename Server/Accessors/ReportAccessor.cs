using Microsoft.EntityFrameworkCore;
using Tower.Server.Enums;
using Tower.Server.Models.Entities;
using Tower.Server.Models.Reports;
using Tower.Server.Models.Responses;
using Tower.Server.Utilities;
using Tower.Server.Utilities.Extensions;

namespace Tower.Server.Accessors;

public class ReportAccessor(TowerDbContext db, TimeProvider time)
{
    /// <summary>How many reported guides, builds and comments make a page of the feed.</summary>
    public const int PageSize = 20;

    /// <summary>A page of what's been reported, most reported first. Page counts from 1.</summary>
    public async Task<PagedResults<ReportedContent>> GetPageAsync(int page, CancellationToken cancellationToken)
    {
        IQueryable<ReportTally> tallies = db.ReportTallies.AsNoTracking();
        int total = await tallies.CountAsync(cancellationToken);
        List<ReportedRow> rows = await tallies
            .OrderByDescending(tally => tally.Count)
            .ThenByDescending(tally => tally.LastReportedAt)
            .ThenBy(tally => tally.Target)
            .ThenBy(tally => tally.TargetId)
            .Skip(Paging.Offset(page, PageSize))
            .Take(PageSize)
            .SelectRows()
            .ToListAsync(cancellationToken);
        return new PagedResults<ReportedContent>(rows.Select(row => row.ToContent()).ToList(), total);
    }

    /// <summary>
    /// Null when there's no such published guide, build or comment, or no such clip from before this week. A clip is the
    /// submitter's own until its round opens, so it can't be reported before then.
    /// </summary>
    public async Task<int?> GetAuthorIdAsync(ReportTarget target, int targetId, CancellationToken cancellationToken)
    {
        DateOnly currentWeek = ClipWeek.Current(time.GetUtcNow());
        return target switch
        {
            ReportTarget.Clips => await db.Clips.AsNoTracking()
                .Where(clip => clip.Id == targetId && clip.Week < currentWeek)
                .Select(clip => (int?)clip.SubmitterId)
                .SingleOrDefaultAsync(cancellationToken),
            ReportTarget.Guides => await db.Guides.AsNoTracking()
                .Where(guide => guide.Id == targetId && guide.IsPublished)
                .Select(guide => (int?)guide.AuthorId)
                .SingleOrDefaultAsync(cancellationToken),
            ReportTarget.Builds => await db.Builds.AsNoTracking()
                .Where(build => build.Id == targetId)
                .Select(build => (int?)build.AuthorId)
                .SingleOrDefaultAsync(cancellationToken),
            ReportTarget.NewsComments => await db.NewsComments.AsNoTracking()
                .Where(comment => comment.Id == targetId)
                .Select(comment => (int?)comment.AuthorId)
                .SingleOrDefaultAsync(cancellationToken),
            ReportTarget.GuideComments => await db.GuideComments.AsNoTracking()
                .Where(comment => comment.Id == targetId)
                .Select(comment => (int?)comment.AuthorId)
                .SingleOrDefaultAsync(cancellationToken),
            _ => await db.BuildComments.AsNoTracking()
                .Where(comment => comment.Id == targetId)
                .Select(comment => (int?)comment.AuthorId)
                .SingleOrDefaultAsync(cancellationToken),
        };
    }

    /// <summary>Records the user's report. A user's report counts once, so reporting the same thing again changes nothing.</summary>
    public async Task ReportAsync(ReportTarget target, int targetId, int reporterId, CancellationToken cancellationToken)
    {
        if (await GetReportsForTarget(target, targetId).AnyAsync(report => report.ReporterId == reporterId, cancellationToken))
        {
            return;
        }

        Report report = target switch
        {
            ReportTarget.Clips => new ClipReport { ClipId = targetId },
            ReportTarget.Guides => new GuideReport { GuideId = targetId },
            ReportTarget.Builds => new BuildReport { BuildId = targetId },
            ReportTarget.NewsComments => new NewsCommentReport { CommentId = targetId },
            ReportTarget.GuideComments => new GuideCommentReport { CommentId = targetId },
            _ => new BuildCommentReport { CommentId = targetId },
        };
        report.ReporterId = reporterId;
        report.ReportedAt = time.GetUtcNow();
        db.Add(report);
        try
        {
            await db.SaveChangesAsync(cancellationToken);
        }
        catch (DbUpdateException exception) when (exception.IsUniqueViolation() || exception.IsForeignKeyViolation())
        {
            // Either the same user's report got in first, or the target was deleted. Neither leaves anything to record.
            db.ChangeTracker.Clear();
        }
    }

    /// <summary>Deletes every report of the guide, build or comment, which itself stays as it is.</summary>
    public async Task DismissAsync(ReportTarget target, int targetId, CancellationToken cancellationToken)
    {
        await GetReportsForTarget(target, targetId).ExecuteDeleteAsync(cancellationToken);
    }

    /// <summary>The target's reports, found through the column that names it.</summary>
    private IQueryable<Report> GetReportsForTarget(ReportTarget target, int targetId)
    {
        return target switch
        {
            ReportTarget.Clips => db.ClipReports.AsNoTracking().Where(report => report.ClipId == targetId),
            ReportTarget.Guides => db.GuideReports.AsNoTracking().Where(report => report.GuideId == targetId),
            ReportTarget.Builds => db.BuildReports.AsNoTracking().Where(report => report.BuildId == targetId),
            ReportTarget.NewsComments => db.NewsCommentReports.AsNoTracking().Where(report => report.CommentId == targetId),
            ReportTarget.GuideComments => db.GuideCommentReports.AsNoTracking().Where(report => report.CommentId == targetId),
            _ => db.BuildCommentReports.AsNoTracking().Where(report => report.CommentId == targetId),
        };
    }
}
