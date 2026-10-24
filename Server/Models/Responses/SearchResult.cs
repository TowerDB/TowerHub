using Tower.Server.Enums;

namespace Tower.Server.Models.Responses;

/// <summary>One match for a search.</summary>
/// <param name="Name">The name of an eternal, item or build, or the title of a guide or news article.</param>
/// <param name="Slug">The slug of an eternal, item or news article. For a guide, its eternal's slug, or null for a general guide. Null for a build.</param>
/// <param name="Id">Set only for a guide or a build.</param>
public record SearchResult(SearchResultKind Kind, string Name, string? Slug, int? Id);
