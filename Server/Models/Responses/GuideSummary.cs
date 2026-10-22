namespace Tower.Server.Models.Responses;

/// <summary>A guide as it's listed, without its body.</summary>
/// <param name="Author">The author's username.</param>
/// <param name="Eternal">Null for a general guide.</param>
/// <param name="UpdatedAt">Null until the guide is edited.</param>
public record GuideSummary(
    int Id,
    string Title,
    string Summary,
    string Author,
    GuideEternal? Eternal,
    DateTimeOffset PublishedAt,
    DateTimeOffset? UpdatedAt,
    int ReadingMinutes);
