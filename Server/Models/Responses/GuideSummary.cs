using Tower.Server.Enums;

namespace Tower.Server.Models.Responses;

/// <summary>A guide as it's listed, without its body.</summary>
/// <param name="Author">The author's username.</param>
/// <param name="AuthorBadge">Shown beside the author's name.</param>
/// <param name="PublishedAt">When a draft was started, until it's published.</param>
/// <param name="UpdatedAt">Null until the guide is edited.</param>
/// <param name="Thumbnail">The key of the site image its card shows. Null for the fallback image.</param>
public record GuideSummary(
    int Id,
    string Slug,
    string Title,
    string Summary,
    string Author,
    BadgeSummary? AuthorBadge,
    GuideCategory Category,
    DateTimeOffset PublishedAt,
    DateTimeOffset? UpdatedAt,
    string? Thumbnail,
    int ReadingMinutes);
