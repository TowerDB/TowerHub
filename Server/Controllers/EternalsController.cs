using Microsoft.AspNetCore.Mvc;
using Tower.Server.Accessors;
using Tower.Server.Models;

namespace Tower.Server.Controllers;

[ApiController]
[Route("api/[controller]")]
public class EternalsController(EternalAccessor eternals) : ControllerBase
{
    [HttpGet]
    public async Task<List<EternalSummary>> GetAllAsync(CancellationToken cancellationToken)
    {
        return await eternals.GetSummariesAsync(cancellationToken);
    }

    [HttpGet("{slug}")]
    public async Task<ActionResult<EternalDetails>> GetAsync(string slug, CancellationToken cancellationToken)
    {
        EternalDetails? eternal = await eternals.GetDetailsAsync(slug, cancellationToken);
        if (eternal is null)
        {
            return NotFound();
        }

        return eternal;
    }
}
