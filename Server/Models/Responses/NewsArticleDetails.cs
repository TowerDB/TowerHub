using Tower.Server.Enums;

namespace Tower.Server.Models.Responses;

/// <summary>A whole news article.</summary>
/// <param name="Author">The author's username.</param>
/// <param name="ImageUrl">Cover art. Null when the article has none.</param>
/// <param name="Body">Markdown.</param>
public record NewsArticleDetails(
    int Id,
    string Slug,
    NewsCategory Category,
    string Title,
    string Summary,
    string Author,
    DateTimeOffset PublishedAt,
    string? ImageUrl,
    string Body);
