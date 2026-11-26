using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Tower.Server.Accessors;
using Tower.Server.Enums;
using Tower.Server.Models.Requests;
using Tower.Server.Models.Responses;
using Tower.Server.Utilities.Auth;
using Tower.Server.Utilities.Cache;

namespace Tower.Server.Controllers;

[ApiController]
[Route("api/[controller]")]
[SignedIn]
public class UsersController(DiscordClient discord, UserAccessor userAccessor) : TowerController(userAccessor)
{
    /// <summary>The signed-in user, or 401 when no one is.</summary>
    [HttpGet("me")]
    public async Task<ActionResult<CurrentUser>> GetCurrentAsync(CancellationToken cancellationToken)
    {
        // The auth cookie slides with use, so the hint does too.
        SignedInHint.Set(Response);
        return await Users.SyncRoleBadgesAsync(SignedInUser, cancellationToken);
    }

    /// <summary>Anyone's page, or 404 for a user with no username, who has nothing to show under one.</summary>
    [AllowAnonymous]
    [HttpGet("{id:int}")]
    public async Task<ActionResult<UserProfile>> GetAsync(int id, CancellationToken cancellationToken)
    {
        CurrentUser? viewer = await GetCurrentUserAsync(cancellationToken);
        UserProfile? profile = await Users.GetProfileAsync(id, viewer, cancellationToken);
        if (profile is null)
        {
            return NotFound();
        }

        return profile;
    }

    /// <summary>Bans the user, deleting what the request asks for with it. Only an admin bans, and never another admin.</summary>
    [HttpPost("{id:int}/ban")]
    public async Task<IActionResult> BanAsync(int id, BanRequest request, CancellationToken cancellationToken)
    {
        CurrentUser user = SignedInUser;
        if (!user.IsAdmin() || !await Users.BanAsync(id, request, cancellationToken))
        {
            return NotFound();
        }

        CurrentUser? banned = await Users.GetCurrentAsync(id, cancellationToken);
        string who = banned is null ? $"User #{id}" : DiscordClient.Describe(banned);
        await discord.NotifyAsync($":hammer: {DiscordClient.Describe(user)} banned {who}.", cancellationToken);
        return NoContent();
    }

    /// <summary>Sets the signed-in user's username, which they choose once, after their first sign-in.</summary>
    [HttpPut("me/username")]
    public async Task<ActionResult<CurrentUser>> SetUsernameAsync(SetUsernameRequest request, CancellationToken cancellationToken)
    {
        CurrentUser user = SignedInUser;
        if (user.IsBanned)
        {
            return NotFound();
        }
        else if (UserAccessor.IsReserved(request.Username) || await Users.IsTakenAsync(request.Username, cancellationToken))
        {
            return Problem(statusCode: StatusCodes.Status409Conflict, detail: "That username is taken.");
        }

        SetUsernameResult result = await Users.SetUsernameAsync(user.Id, request.Username, cancellationToken);
        if (result == SetUsernameResult.Taken)
        {
            return Problem(statusCode: StatusCodes.Status409Conflict, detail: "That username is taken.");
        }
        else if (result == SetUsernameResult.AlreadySet)
        {
            return Problem(statusCode: StatusCodes.Status403Forbidden, detail: "A username can't be changed once it's set.");
        }

        CurrentUser? updated = await Users.GetCurrentAsync(user.Id, cancellationToken);
        if (updated is null)
        {
            return NotFound();
        }

        return updated;
    }

    /// <summary>Shows one of the signed-in user's earned badges beside their name, or none. 404 for a badge they haven't earned.</summary>
    [HttpPut("me/badge")]
    public async Task<ActionResult<CurrentUser>> SetBadgeAsync(SetBadgeRequest request, CancellationToken cancellationToken)
    {
        CurrentUser user = SignedInUser;
        BadgeSummary? badge = user.Badges.SingleOrDefault(earned => earned.Id == request.BadgeId);
        if (user.IsBanned || (request.BadgeId is not null && badge is null))
        {
            return NotFound();
        }

        await Users.SetBadgeAsync(user.Id, request.BadgeId, cancellationToken);
        return user with { Badge = badge };
    }
}
