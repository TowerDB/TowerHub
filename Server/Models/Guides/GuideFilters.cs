namespace Tower.Server.Models.Guides;

/// <summary>What narrows a list of guides. Each can be null.</summary>
/// <param name="Search">Keeps guides whose title contains it, ignoring case.</param>
/// <param name="Category">General keeps guides about no eternal, Eternal keeps guides about any, and an eternal's slug keeps that eternal's.</param>
/// <param name="Author">Keeps the guides of the user with this username, ignoring case.</param>
public record GuideFilters(string? Search, string? Category, string? Author)
{
    public const string General = "general";
    public const string Eternal = "eternal";
}
