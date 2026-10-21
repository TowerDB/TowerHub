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
}
