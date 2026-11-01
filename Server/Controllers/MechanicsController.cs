using Microsoft.AspNetCore.Mvc;
using Tower.Server.Models.Responses;
using Tower.Server.Utilities.Cache;
using Tower.Server.Utilities.Extensions;

namespace Tower.Server.Controllers;

[ApiController]
[Route("api/[controller]")]
public class MechanicsController(GameDataCache cache) : ControllerBase
{
    /// <summary>Every glossary term, ordered by name.</summary>
    [HttpGet]
    public async Task<IReadOnlyList<MechanicDetails>> GetAllAsync(CancellationToken cancellationToken)
    {
        GameData game = await cache.GetAsync(cancellationToken);
        return game.Mechanics;
    }

    /// <summary>The glossary term whose name makes the slug: "Airborne Attack" is airborne-attack.</summary>
    [HttpGet("{slug}")]
    public async Task<ActionResult<MechanicDetails>> GetAsync(string slug, CancellationToken cancellationToken)
    {
        GameData game = await cache.GetAsync(cancellationToken);
        MechanicDetails? mechanic = game.Mechanics.FirstOrDefault(candidate => candidate.Name.ToSlug() == slug);
        if (mechanic is null)
        {
            return NotFound();
        }

        return mechanic;
    }
}
