using Tower.Server.Enums;

namespace Tower.Server.Models.Entities;

/// <summary>A row of the ReportTallies view: one guide, build or comment users have reported, and how many have. Read-only.</summary>
public class ReportTally
{
    public ReportTarget Target { get; set; }
    /// <summary>The guide's, build's or comment's Id.</summary>
    public int TargetId { get; set; }
    /// <summary>For a comment, the Id of the article, guide or build it's on. Null otherwise.</summary>
    public int? CommentTargetId { get; set; }
    public int AuthorId { get; set; }
    /// <summary>A guide's title, a build's name or a comment's body.</summary>
    public required string Text { get; set; }
    public int Count { get; set; }
    public DateTimeOffset LastReportedAt { get; set; }
    /// <summary>A guide's or build's slug. Null for a comment.</summary>
    public string? Slug { get; set; }

    public User Author { get; set; } = null!;
}
