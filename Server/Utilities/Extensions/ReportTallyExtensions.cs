using Tower.Server.Models.Entities;
using Tower.Server.Models.Responses;

namespace Tower.Server.Utilities.Extensions;

public static class ReportTallyExtensions
{
    /// <summary>Projects each tally into what admins see of the guide, build or comment it counts.</summary>
    public static IQueryable<ReportedContent> SelectReportedContent(this IQueryable<ReportTally> tallies)
    {
        return tallies.Select(tally => new ReportedContent(
            tally.Target,
            tally.TargetId,
            tally.Slug,
            tally.CommentTargetId,
            tally.AuthorId,
            tally.Author.Username,
            tally.Author.AvatarUrl,
            tally.Text,
            tally.Count,
            tally.LastReportedAt));
    }
}
