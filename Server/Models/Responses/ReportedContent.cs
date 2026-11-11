using Tower.Server.Enums;

namespace Tower.Server.Models.Responses;

/// <summary>A guide, build or comment users have reported, as admins review it.</summary>
/// <param name="Id">The guide's, build's or comment's Id.</param>
/// <param name="Slug">A guide's or build's address. Null for a comment.</param>
/// <param name="CommentTargetId">For a comment, the Id of the article, guide or build it's on, which the comments API takes. Null otherwise.</param>
/// <param name="Author">The author's username.</param>
/// <param name="AvatarUrl">On Discord's image servers, or Steam's until a user from then signs in again. Null for TowerHub's own accounts.</param>
/// <param name="Text">A guide's title, a build's name or a comment's body.</param>
/// <param name="ReportCount">How many users have reported it since its reports were last dismissed.</param>
public record ReportedContent(
    ReportTarget Target,
    int Id,
    string? Slug,
    int? CommentTargetId,
    int AuthorId,
    string? Author,
    string? AvatarUrl,
    string Text,
    int ReportCount,
    DateTimeOffset LastReportedAt);
