using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Tower.Server.Accessors;
using Tower.Server.Models.Requests;
using Tower.Server.Models.Responses;

namespace Tower.Server.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class UsersController(UserAccessor userAccessor) : TowerController(userAccessor)
{
    /// <summary>The signed-in user, or 401 when no one is.</summary>
    [HttpGet("me")]
    public async Task<ActionResult<CurrentUser>> GetCurrentAsync(CancellationToken cancellationToken)
    {
        CurrentUser? user = await GetCurrentUserAsync(cancellationToken);
        if (user is null)
        {
            return Unauthorized();
        }

        return user;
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
        CurrentUser? user = await GetCurrentUserAsync(cancellationToken);
        if (user is null)
        {
            return Unauthorized();
        }
        else if (!user.IsAdmin() || !await Users.BanAsync(id, request, cancellationToken))
        {
            return NotFound();
        }

        return NoContent();
    }

    /// <summary>Sets the signed-in user's username, which they choose once, after their first sign-in.</summary>
    [HttpPut("me/username")]
    public async Task<ActionResult<CurrentUser>> SetUsernameAsync(SetUsernameRequest request, CancellationToken cancellationToken)
    {
        int? id = GetUserId();
        if (id is null)
        {
            return Unauthorized();
        }
        else if (UserAccessor.IsReserved(request.Username) || await Users.IsTakenAsync(request.Username, cancellationToken))
        {
            return Problem(statusCode: StatusCodes.Status409Conflict, detail: "That username is taken.");
        }
        else if (!await Users.SetUsernameAsync(id.Value, request.Username, cancellationToken))
        {
            return Problem(statusCode: StatusCodes.Status403Forbidden, detail: "A username can't be changed once it's set.");
        }

        CurrentUser? user = await Users.GetCurrentAsync(id.Value, cancellationToken);
        if (user is null)
        {
            return Unauthorized();
        }

        return user;
    }
}
