using Tower.Server.Enums;

namespace Tower.Server.Models.Responses;

/// <summary>One match for a search.</summary>
/// <param name="Name">The eternal's or item's name, or the guide's title.</param>
/// <param name="Slug">The eternal's or item's slug. For a guide, its eternal's slug, or null for a general guide.</param>
/// <param name="GuideId">Set only for a guide.</param>
public record SearchResult(SearchResultKind Kind, string Name, string? Slug, int? GuideId);
