namespace Tower.Server.Models.Responses;

/// <summary>A whole guide.</summary>
/// <param name="Author">The author's username.</param>
/// <param name="Eternal">Null for a general guide.</param>
/// <param name="UpdatedAt">Null until the guide is edited.</param>
/// <param name="Body">Markdown.</param>
/// <param name="CanEdit">Whether the signed-in user can edit and delete the guide.</param>
public record GuideDetails(
    int Id,
    string Title,
    string Summary,
    int AuthorId,
    string Author,
    GuideEternal? Eternal,
    DateTimeOffset PublishedAt,
    DateTimeOffset? UpdatedAt,
    int ReadingMinutes,
    string Body,
    bool CanEdit);
