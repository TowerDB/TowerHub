using System.Security.Claims;
using Microsoft.AspNetCore.Mvc;
using Tower.Server.Accessors;
using Tower.Server.Models.Responses;
using Tower.Server.Utilities.Auth;

namespace Tower.Server.Controllers;

public abstract class TowerController(UserAccessor users) : ControllerBase
{
    private bool _isUserLoaded;
    private CurrentUser? _user;

    protected UserAccessor Users { get; } = users;

    /// <summary>
    /// The signed-in user, for an action marked <see cref="SignedInAttribute"/>, which answers 401 before the action runs
    /// when there isn't one.
    /// </summary>
    protected CurrentUser SignedInUser => _user ?? throw new InvalidOperationException("The action needs [SignedIn] to read the user.");

    /// <summary>The signed-in user's Id from the auth cookie, or null when no one is signed in.</summary>
    protected int? GetUserId()
    {
        if (!int.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out int id))
        {
            return null;
        }

        return id;
    }

    /// <summary>
    /// Null when no one is signed in, or their account was deleted while its cookie was still valid. Read from the database
    /// on the first call and kept for the rest of the request.
    /// </summary>
    internal async Task<CurrentUser?> GetCurrentUserAsync(CancellationToken cancellationToken)
    {
        if (!_isUserLoaded)
        {
            int? id = GetUserId();
            _user = id is null ? null : await Users.GetCurrentAsync(id.Value, cancellationToken);
            _isUserLoaded = true;
        }

        return _user;
    }
}
