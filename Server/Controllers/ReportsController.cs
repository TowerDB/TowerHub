using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Tower.Server.Accessors;
using Tower.Server.Enums;
using Tower.Server.Models.Responses;

namespace Tower.Server.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class ReportsController(ReportAccessor reports, UserAccessor userAccessor) : TowerController(userAccessor)
{
    /// <summary>Admins only. A page of the guides, builds and comments users have reported, most reported first. Page counts from 1.</summary>
    [HttpGet]
    public async Task<ActionResult<PagedResults<ReportedContent>>> GetPageAsync(int? page, CancellationToken cancellationToken)
    {
        CurrentUser? user = await GetCurrentUserAsync(cancellationToken);
        if (user is null)
        {
            return Unauthorized();
        }
        else if (!user.IsAdmin())
        {
            return NotFound();
        }

        return await reports.GetPageAsync(page > 0 ? page.Value : 1, cancellationToken);
    }

    /// <summary>Reports a guide, build or comment to the admins. A user's report counts once, however often they send it.</summary>
    [HttpPost("{target}/{targetId:int}")]
    public async Task<IActionResult> ReportAsync(ReportTarget target, int targetId, CancellationToken cancellationToken)
    {
        CurrentUser? user = await GetCurrentUserAsync(cancellationToken);
        if (user is null)
        {
            return Unauthorized();
        }
        else if (user.IsBanned)
        {
            return NotFound();
        }

        // No one reports their own work.
        int? authorId = await reports.GetAuthorIdAsync(target, targetId, cancellationToken);
        if (authorId is null || authorId == user.Id)
        {
            return NotFound();
        }

        await reports.ReportAsync(target, targetId, user.Id, cancellationToken);
        return NoContent();
    }

    /// <summary>Admins only. Deletes every report of the guide, build or comment, which itself stays.</summary>
    [HttpDelete("{target}/{targetId:int}")]
    public async Task<IActionResult> DismissAsync(ReportTarget target, int targetId, CancellationToken cancellationToken)
    {
        CurrentUser? user = await GetCurrentUserAsync(cancellationToken);
        if (user is null)
        {
            return Unauthorized();
        }
        else if (!user.IsAdmin())
        {
            return NotFound();
        }

        await reports.DismissAsync(target, targetId, cancellationToken);
        return NoContent();
    }
}
