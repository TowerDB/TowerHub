using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Tower.Server.Accessors;
using Tower.Server.Enums;
using Tower.Server.Models.Requests;
using Tower.Server.Models.Responses;

namespace Tower.Server.Controllers;

[ApiController]
[Route("api/[controller]")]
public class RatingsController(RatingAccessor ratings, UserAccessor userAccessor) : TowerController(userAccessor)
{
    /// <summary>How a guide or build is rated (target is guides or builds), with the signed-in user's own rating.</summary>
    [HttpGet("{target}/{targetId:int}")]
    public async Task<ActionResult<RatingSummary>> GetAsync(RatingTarget target, int targetId, CancellationToken cancellationToken)
    {
        CurrentUser? user = await GetCurrentUserAsync(cancellationToken);
        RatingSummary? summary = await ratings.GetSummaryAsync(target, targetId, user, cancellationToken);
        if (summary is null)
        {
            return NotFound();
        }

        return summary;
    }

    /// <summary>Sets the signed-in user's rating, replacing their earlier one.</summary>
    [Authorize]
    [HttpPut("{target}/{targetId:int}")]
    public async Task<ActionResult<RatingSummary>> SetAsync(RatingTarget target, int targetId, RatingRequest request, CancellationToken cancellationToken)
    {
        CurrentUser? user = await GetCurrentUserAsync(cancellationToken);
        if (user is null)
        {
            return Unauthorized();
        }
        else if (!user.CanRate())
        {
            return Problem(statusCode: StatusCodes.Status403Forbidden, detail: "You can't rate while you're banned.");
        }

        int? authorId = await ratings.GetAuthorIdAsync(target, targetId, cancellationToken);
        if (authorId is null)
        {
            return NotFound();
        }
        else if (authorId == user.Id)
        {
            return Problem(statusCode: StatusCodes.Status403Forbidden, detail: "You can't rate your own work.");
        }

        await ratings.SetAsync(target, targetId, user.Id, request.Value, cancellationToken);
        RatingSummary? summary = await ratings.GetSummaryAsync(target, targetId, user, cancellationToken);
        if (summary is null)
        {
            return NotFound();
        }

        return summary;
    }
}
