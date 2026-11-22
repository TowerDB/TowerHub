using Tower.Server.Enums;

namespace Tower.Server.Models.Reports;

/// <summary>A ReportTallies row with its author, flat as the view is. It becomes a <c>ReportedContent</c> of its target's kind.</summary>
public record ReportedRow(
    ReportTarget Target,
    int TargetId,
    string? Slug,
    int? CommentTargetId,
    int AuthorId,
    string? Author,
    string? AvatarUrl,
    string Text,
    int Count,
    DateTimeOffset LastReportedAt,
    ClipPlatform? ClipPlatform,
    string? ClipVideoId);
