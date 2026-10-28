using Microsoft.AspNetCore.Mvc;
using Tower.Server.Enums;
using Tower.Server.Models.Items;
using Tower.Server.Models.Responses;
using Tower.Server.Utilities.Cache;
using Tower.Server.Utilities.Extensions;

namespace Tower.Server.Controllers;

[ApiController]
[Route("api/[controller]")]
public class ItemsController(GameDataCache cache) : ControllerBase
{
    private const int DefaultPageSize = 10;
    private const int MaxPageSize = 50;

    /// <summary>
    /// A page of the items in the game, by slot then name, narrowed by a search of the names, by slot, by eternal's slug and by
    /// mechanics, of which an item must have every one. page counts from 1, and pageSize defaults to 10 and is capped at 50.
    /// </summary>
    [HttpGet]
    public async Task<PagedResults<ItemSummary>> GetPageAsync(string? search, ItemSlot? slot, string? eternal, [FromQuery] List<string>? mechanics, int? page, int? pageSize, CancellationToken cancellationToken)
    {
        string? text = string.IsNullOrWhiteSpace(search) ? null : search.Trim();
        string? eternalSlug = string.IsNullOrWhiteSpace(eternal) ? null : eternal.Trim();
        int pageNumber = page > 0 ? page.Value : 1;
        int size = pageSize > 0 ? Math.Min(pageSize.Value, MaxPageSize) : DefaultPageSize;
        ItemFilters filters = new(text, slot, eternalSlug, (mechanics ?? []).Where(name => !string.IsNullOrWhiteSpace(name)).Select(name => name.Trim()).ToList());

        GameData game = await cache.GetAsync(cancellationToken);
        List<ItemDetails> matching = game.Items.Matching(filters).ToList();
        int skip = (int)Math.Min((long)(pageNumber - 1) * size, int.MaxValue);
        List<ItemSummary> items = matching.Skip(skip).Take(size).Select(item => item.ToSummary(game.Eternals)).ToList();
        return new PagedResults<ItemSummary>(items, matching.Count);
    }

    /// <summary>What each patch changed about the item and its abilities, newest patch first.</summary>
    [HttpGet("{slug}/changelog")]
    public async Task<ActionResult<List<ChangelogPatch>>> GetChangelogAsync(string slug, CancellationToken cancellationToken)
    {
        GameData game = await cache.GetAsync(cancellationToken);
        if (!game.ItemChangelogsBySlug.TryGetValue(slug, out List<ChangelogPatch>? changelog))
        {
            return NotFound();
        }

        return changelog;
    }
}
