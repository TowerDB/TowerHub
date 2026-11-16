namespace Tower.Server.Utilities.Auth;

/// <summary>
/// A cookie the client can read, unlike the HttpOnly auth cookie, so it asks for the current user only when it's there and a
/// visitor makes no request that answers 401. It's a hint, never proof: the auth cookie still decides who is signed in.
/// </summary>
public static class SignedInHint
{
    public const string CookieName = "towerhub.signedin";

    // Matches the auth cookie's lifetime.
    private static readonly TimeSpan Lifetime = TimeSpan.FromDays(14);

    public static void Set(HttpResponse response)
    {
        response.Cookies.Append(CookieName, "1", CreateOptions(DateTimeOffset.UtcNow + Lifetime));
    }

    public static void Clear(HttpResponse response)
    {
        response.Cookies.Delete(CookieName, CreateOptions(null));
    }

    private static CookieOptions CreateOptions(DateTimeOffset? expires)
    {
        return new()
        {
            HttpOnly = false,
            SameSite = SameSiteMode.Lax,
            Path = "/",
            Expires = expires,
            IsEssential = true,
        };
    }
}
