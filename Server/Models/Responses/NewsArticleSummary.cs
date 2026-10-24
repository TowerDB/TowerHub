using Tower.Server.Enums;

namespace Tower.Server.Models.Responses;

/// <summary>A news article as it's listed, without its body.</summary>
/// <param name="Author">The author's username.</param>
/// <param name="ImageUrl">Cover art. Null when the article has none.</param>
public record NewsArticleSummary(
    string Slug,
    NewsCategory Category,
    string Title,
    string Summary,
    string Author,
    DateTimeOffset PublishedAt,
    string? ImageUrl,
    int ReadingMinutes);
