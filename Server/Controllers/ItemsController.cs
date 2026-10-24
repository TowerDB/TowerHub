using Microsoft.AspNetCore.Mvc;
using Tower.Server.Models.Responses;
using Tower.Server.Utilities.Cache;

namespace Tower.Server.Controllers;

[ApiController]
[Route("api/[controller]")]
public class ItemsController(GameDataCache cache) : ControllerBase
{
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
