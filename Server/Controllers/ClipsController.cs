using Microsoft.AspNetCore.Mvc;
using Tower.Server.Accessors;
using Tower.Server.Models.Clips;
using Tower.Server.Models.Requests;
using Tower.Server.Models.Responses;
using Tower.Server.Utilities;
using Tower.Server.Utilities.Auth;

namespace Tower.Server.Controllers;

/// <summary>
/// Clip of the Week: users submit one clip a week, vote on last week's clips through this one, and the winner is featured the
/// week after. Reports go through <see cref="ReportsController"/>.
/// </summary>
[ApiController]
[Route("api/[controller]")]
public class ClipsController(ClipAccessor clips, ShadowRealm shadowRealm, UserAccessor userAccessor) : TowerController(userAccessor)
{
    /// <summary>The winner of the round that closed last week, which the home page shows all week. 204 when none got a like.</summary>
    [HttpGet("featured")]
    public async Task<ActionResult<ClipSummary>> GetFeaturedAsync(CancellationToken cancellationToken)
    {
        ClipSummary? clip = await clips.GetFeaturedAsync(cancellationToken);
        if (clip is null)
        {
            return NoContent();
        }

        return clip;
    }

    /// <summary>This week's round: the clips submitted last week, with the signed-in user's queue of those left to rate.</summary>
    [HttpGet("queue")]
    public async Task<ClipQueue> GetQueueAsync(CancellationToken cancellationToken)
    {
        CurrentUser? user = await GetCurrentUserAsync(cancellationToken);
        return await clips.GetQueueAsync(user?.Id, cancellationToken);
    }

    /// <summary>The top 10 of the round that closed last week, most liked first. The same for everyone.</summary>
    [HttpGet("previous/standings")]
    public async Task<List<ClipStanding>> GetPreviousStandingsAsync(CancellationToken cancellationToken)
    {
        return await clips.GetPreviousStandingsAsync(cancellationToken);
    }

    /// <summary>The signed-in user's clip for this week. 204 until they submit one.</summary>
    [SignedIn]
    [HttpGet("submission")]
    public async Task<ActionResult<ClipSummary>> GetSubmissionAsync(CancellationToken cancellationToken)
    {
        ClipSummary? clip = await clips.GetSubmissionAsync(SignedInUser.Id, cancellationToken);
        if (clip is null)
        {
            return NoContent();
        }

        return clip;
    }

    /// <summary>Submits a clip for this week under the signed-in user's username, replacing their earlier one.</summary>
    [SignedIn]
    [HttpPut("submission")]
    public async Task<IActionResult> SubmitAsync(ClipRequest request, CancellationToken cancellationToken)
    {
        CurrentUser user = SignedInUser;
        string title = request.Title.Trim();
        if (!user.CanPublish())
        {
            return NotFound();
        }
        else if (await shadowRealm.BanIfBlacklistedAsync(user, "a clip's title", [title], cancellationToken))
        {
            return Problem(statusCode: StatusCodes.Status404NotFound, detail: ShadowRealm.BannedMessage);
        }

        ClipVideo? video = ClipLinks.Parse(request.Link);
        if (title.Length < ClipRequest.MinTitleLength)
        {
            return Problem(statusCode: StatusCodes.Status400BadRequest, detail: ClipRequest.TitleRule);
        }
        else if (video is null)
        {
            return Problem(statusCode: StatusCodes.Status400BadRequest, detail: ClipRequest.LinkRule);
        }

        int? id = await clips.SubmitAsync(user.Id, title, video, cancellationToken);
        if (id is null)
        {
            return Problem(statusCode: StatusCodes.Status409Conflict, detail: "This clip has already been submitted.");
        }

        return NoContent();
    }

    /// <summary>Rates a clip in this week's round, which is final. Only likes count toward winning.</summary>
    [SignedIn]
    [HttpPost("{id:int}/rating")]
    public async Task<IActionResult> RateAsync(int id, ClipRatingRequest request, CancellationToken cancellationToken)
    {
        CurrentUser user = SignedInUser;
        if (user.IsBanned)
        {
            return NotFound();
        }

        // Only the round being voted on is open, and no one rates their own clip.
        ClipOwner? clip = await clips.GetOwnerAsync(id, cancellationToken);
        if (clip is null || clip.Week != clips.GetRoundWeek() || clip.SubmitterId == user.Id)
        {
            return NotFound();
        }

        if (!await clips.RateAsync(id, user.Id, request.IsLiked!.Value, cancellationToken))
        {
            return Problem(statusCode: StatusCodes.Status409Conflict, detail: "You've already rated this clip.");
        }

        return NoContent();
    }

    /// <summary>Admins only. Deletes the clip with its ratings and reports, which lets its submitter submit another that week.</summary>
    [SignedIn]
    [HttpDelete("{id:int}")]
    public async Task<IActionResult> DeleteAsync(int id, CancellationToken cancellationToken)
    {
        if (!SignedInUser.IsAdmin() || await clips.GetOwnerAsync(id, cancellationToken) is null)
        {
            return NotFound();
        }

        await clips.DeleteAsync(id, cancellationToken);
        return NoContent();
    }
}
