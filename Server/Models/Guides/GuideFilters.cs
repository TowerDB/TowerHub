using Tower.Server.Enums;

namespace Tower.Server.Models.Guides;

/// <summary>What narrows a list of guides. Each can be null.</summary>
/// <param name="Search">Keeps guides whose title contains it, ignoring case.</param>
/// <param name="Category">Keeps the guides in it.</param>
/// <param name="Author">Keeps the guides of the user with this username, ignoring case.</param>
public record GuideFilters(string? Search, GuideCategory? Category, string? Author);
