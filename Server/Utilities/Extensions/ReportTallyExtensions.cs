using Tower.Server.Enums;
using Tower.Server.Models.Entities;
using Tower.Server.Models.Reports;
using Tower.Server.Models.Responses;

namespace Tower.Server.Utilities.Extensions;

public static class ReportTallyExtensions
{
    /// <summary>Projects each tally with its author. <see cref="ToContent"/> then gives each its kind, which a query can't.</summary>
    public static IQueryable<ReportedRow> SelectRows(this IQueryable<ReportTally> tallies)
    {
        return tallies.Select(tally => new ReportedRow(
            tally.Target,
            tally.TargetId,
            tally.Slug,
            tally.CommentTargetId,
            tally.AuthorId,
            tally.Author.Username,
            tally.Author.AvatarUrl,
            tally.Text,
            tally.Count,
            tally.LastReportedAt,
            tally.ClipPlatform,
            tally.ClipVideoId));
    }

    /// <summary>The guide, build, comment or clip a row counts, with what's particular to its kind.</summary>
    public static ReportedContent ToContent(this ReportedRow row)
    {
        switch (row.Target)
        {
            case ReportTarget.Guides:
            case ReportTarget.Builds:
                return new ReportedPage
                {
                    Target = row.Target,
                    Id = row.TargetId,
                    AuthorId = row.AuthorId,
                    Author = row.Author,
                    AvatarUrl = row.AvatarUrl,
                    Text = row.Text,
                    ReportCount = row.Count,
                    LastReportedAt = row.LastReportedAt,
                    Slug = row.Slug!,
                };
            case ReportTarget.NewsComments:
            case ReportTarget.GuideComments:
            case ReportTarget.BuildComments:
                return new ReportedComment
                {
                    Target = row.Target,
                    Id = row.TargetId,
                    AuthorId = row.AuthorId,
                    Author = row.Author,
                    AvatarUrl = row.AvatarUrl,
                    Text = row.Text,
                    ReportCount = row.Count,
                    LastReportedAt = row.LastReportedAt,
                    CommentTargetId = row.CommentTargetId!.Value,
                };
            case ReportTarget.Clips:
                return new ReportedClip
                {
                    Target = row.Target,
                    Id = row.TargetId,
                    AuthorId = row.AuthorId,
                    Author = row.Author,
                    AvatarUrl = row.AvatarUrl,
                    Text = row.Text,
                    ReportCount = row.Count,
                    LastReportedAt = row.LastReportedAt,
                    Platform = row.ClipPlatform!.Value,
                    VideoId = row.ClipVideoId!,
                };
            default:
                throw new ArgumentOutOfRangeException(nameof(row), row.Target, "No kind of reported content for this target.");
        }
    }
}
