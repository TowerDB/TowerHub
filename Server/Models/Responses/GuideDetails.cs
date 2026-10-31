using Tower.Server.Enums;

namespace Tower.Server.Models.Responses;

/// <summary>A whole guide.</summary>
/// <param name="Author">The author's username.</param>
/// <param name="IsPublished">False for a draft, which only its author gets.</param>
/// <param name="PublishedAt">When a draft was started, until it's published.</param>
/// <param name="UpdatedAt">Null until the guide is edited.</param>
/// <param name="Body">Markdown.</param>
/// <param name="CanEdit">Whether the signed-in user can edit the guide.</param>
/// <param name="CanDelete">Whether the signed-in user can delete the guide.</param>
public record GuideDetails(
    int Id,
    string Slug,
    string Title,
    string Summary,
    int AuthorId,
    string Author,
    GuideCategory Category,
    bool IsPublished,
    DateTimeOffset PublishedAt,
    DateTimeOffset? UpdatedAt,
    int ReadingMinutes,
    string Body,
    bool CanEdit,
    bool CanDelete);
