using Microsoft.AspNetCore.Mvc;
using Tower.Server.Accessors;
using Tower.Server.Enums;
using Tower.Server.Models.Responses;
using Tower.Server.Utilities.Auth;
using Tower.Server.Utilities.Cache;
using Tower.Server.Utilities.Pages;

namespace Tower.Server.Controllers;

[ApiController]
[Route("api/[controller]")]
[SignedIn]
public class ReportsController(ReportAccessor reports, DiscordClient discord, UserAccessor userAccessor) : TowerController(userAccessor)
{
    /// <summary>Admins only. A page of the guides, builds, comments and clips users have reported, most reported first. Page counts from 1.</summary>
    [HttpGet]
    public async Task<ActionResult<PagedResults<ReportedContent>>> GetPageAsync(int? page, CancellationToken cancellationToken)
    {
        CurrentUser user = SignedInUser;
        if (!user.IsAdmin())
        {
            return NotFound();
        }

        return await reports.GetPageAsync(page > 0 ? page.Value : 1, cancellationToken);
    }

    /// <summary>Reports a guide, build, comment or clip to the admins. A user's report counts once, however often they send it.</summary>
    [HttpPost("{target}/{targetId:int}")]
    public async Task<IActionResult> ReportAsync(ReportTarget target, int targetId, CancellationToken cancellationToken)
    {
        CurrentUser user = SignedInUser;
        if (user.IsBanned)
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
        await discord.NotifyAsync($":warning: {DiscordClient.Describe(user)} reported {Describe(target, targetId)}. [Review reports]({ClientPageRenderer.SiteUrl}/reports)", cancellationToken);
        return NoContent();
    }

    /// <summary>Admins only. Deletes every report of the guide, build, comment or clip, which itself stays.</summary>
    [HttpDelete("{target}/{targetId:int}")]
    public async Task<IActionResult> DismissAsync(ReportTarget target, int targetId, CancellationToken cancellationToken)
    {
        CurrentUser user = SignedInUser;
        if (!user.IsAdmin())
        {
            return NotFound();
        }

        await reports.DismissAsync(target, targetId, cancellationToken);
        return NoContent();
    }

    /// <summary>Every kind of comment reads as just "a comment" in Discord.</summary>
    private static string Describe(ReportTarget target, int targetId)
    {
        string noun = target switch
        {
            ReportTarget.Guides => "a guide",
            ReportTarget.Builds => "a build",
            ReportTarget.Clips => "a clip",
            _ => "a comment",
        };
        return $"{noun} (#{targetId})";
    }
}
