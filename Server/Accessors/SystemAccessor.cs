using Tower.Server.Enums;
using Tower.Server.Models.Responses;
using Tower.Server.Utilities.Cache;

namespace Tower.Server.Accessors;

public class SystemAccessor(GameDataCache cache)
{

    /// <summary>The game as of the latest patch, without its version history.</summary>
    public async Task<GameDataResponse> GetGameDataAsync(CancellationToken cancellationToken)
    {
        GameData game = await cache.GetAsync(cancellationToken);
        return new GameDataResponse(game.Eternals, game.Items);
    }

    /// <summary>Eternals whose name starts with the text, then items whose name contains it, ignoring case. An item also matches when its eternal's name starts with it. Up to take of each.</summary>
    public async Task<List<SearchResult>> SearchAsync(string text, int take, CancellationToken cancellationToken)
    {
        GameData game = await cache.GetAsync(cancellationToken, bypassCheck: true);
        HashSet<string> matchingEternalSlugs = game.Eternals
            .Where(eternal => eternal.Name.StartsWith(text, StringComparison.OrdinalIgnoreCase))
            .Select(eternal => eternal.Slug)
            .ToHashSet();

        List<SearchResult> results = game.Eternals
            .Where(eternal => eternal.Name.StartsWith(text, StringComparison.OrdinalIgnoreCase))
            .Take(take)
            .Select(eternal => new SearchResult(SearchResultKind.Eternal, eternal.Name, eternal.Slug, null))
            .ToList();
        results.AddRange(game.Items
            .Where(item => item.Name.Contains(text, StringComparison.OrdinalIgnoreCase)
                || (item.EternalSlug is not null && matchingEternalSlugs.Contains(item.EternalSlug)))
            .Take(take)
            .Select(item => new SearchResult(SearchResultKind.Item, item.Name, item.Slug, null)));
        return results;
    }
}
