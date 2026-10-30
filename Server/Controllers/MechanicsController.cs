using Microsoft.AspNetCore.Mvc;
using Tower.Server.Models.Responses;
using Tower.Server.Utilities.Cache;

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
}
