using Microsoft.AspNetCore.Mvc;
using Tower.Server.Models.Responses;
using Tower.Server.Utilities.Cache;

namespace Tower.Server.Controllers;

[ApiController]
[Route("api/[controller]")]
public class EternalsController(GameDataCache cache) : ControllerBase
{
    [HttpGet]
    public async Task<IReadOnlyList<EternalSummary>> GetAllAsync(CancellationToken cancellationToken)
    {
        GameData game = await cache.GetAsync(cancellationToken);
        return game.Eternals;
    }

    [HttpGet("{slug}")]
    public async Task<ActionResult<EternalDetails>> GetAsync(string slug, CancellationToken cancellationToken)
    {
        GameData game = await cache.GetAsync(cancellationToken);
        if (!game.EternalsBySlug.TryGetValue(slug, out EternalDetails? eternal))
        {
            return NotFound();
        }

        return eternal;
    }

    /// <summary>What each patch changed about the eternal, its core ability and its items, newest patch first.</summary>
    [HttpGet("{slug}/changelog")]
    public async Task<ActionResult<List<ChangelogPatch>>> GetChangelogAsync(string slug, CancellationToken cancellationToken)
    {
        GameData game = await cache.GetAsync(cancellationToken);
        if (!game.EternalChangelogsBySlug.TryGetValue(slug, out List<ChangelogPatch>? changelog))
        {
            return NotFound();
        }

        return changelog;
    }
}
