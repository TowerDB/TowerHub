using Tower.Server.Enums;

namespace Tower.Server.Models.Responses;

/// <summary>One match for a search.</summary>
/// <param name="Name">The name of an eternal, item or build, or the title of a guide or news article.</param>
public record SearchResult(SearchResultKind Kind, string Name, string Slug);
