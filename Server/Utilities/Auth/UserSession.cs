using System.Security.Claims;

namespace Tower.Server.Utilities.Auth;

/// <summary>What the sign-in cookie holds: the user's Id and nothing else, as their role and ban are read fresh on each request.</summary>
public record UserSession(int UserId)
{
    /// <summary>Null when no one is signed in.</summary>
    public static UserSession? From(ClaimsPrincipal principal)
    {
        if (!int.TryParse(principal.FindFirstValue(ClaimTypes.NameIdentifier), out int userId))
        {
            return null;
        }

        return new UserSession(userId);
    }

    public ClaimsPrincipal ToPrincipal(string authenticationType)
    {
        Claim[] claims = [new Claim(ClaimTypes.NameIdentifier, UserId.ToString())];
        return new ClaimsPrincipal(new ClaimsIdentity(claims, authenticationType));
    }
}
