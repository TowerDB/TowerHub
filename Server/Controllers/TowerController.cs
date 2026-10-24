using System.Security.Claims;
using Microsoft.AspNetCore.Mvc;
using Tower.Server.Accessors;
using Tower.Server.Models.Responses;

namespace Tower.Server.Controllers;

public abstract class TowerController(UserAccessor users) : ControllerBase
{
    protected UserAccessor Users { get; } = users;

    /// <summary>The signed-in user's Id from the auth cookie, or null when no one is signed in.</summary>
    protected int? GetUserId()
    {
        if (!int.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out int id))
        {
            return null;
        }

        return id;
    }

    /// <summary>Null when no one is signed in, or their account was deleted while its cookie was still valid.</summary>
    protected async Task<CurrentUser?> GetCurrentUserAsync(CancellationToken cancellationToken)
    {
        int? id = GetUserId();
        if (id is null)
        {
            return null;
        }

        return await Users.GetCurrentAsync(id.Value, cancellationToken);
    }
}
