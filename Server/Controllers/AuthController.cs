using AspNet.Security.OpenId.Steam;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Mvc;
using Tower.Server.Accessors;
using Tower.Server.Utilities.Auth;

namespace Tower.Server.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AuthController(UserAccessor userAccessor) : TowerController(userAccessor)
{
    /// <summary>Sends the browser to Steam to sign in. Steam returns it to the callback, which sends it on to returnUrl.</summary>
    [HttpGet("steam/login")]
    public IActionResult LoginWithSteam(string? returnUrl)
    {
        AuthenticationProperties properties = new()
        {
            // Only a path on this site, so the sign-in can't be used to send someone elsewhere.
            RedirectUri = Url.IsLocalUrl(returnUrl) ? returnUrl : "/",
            // Otherwise the cookie would go when the browser closes.
            IsPersistent = true,
        };
        return Challenge(properties, SteamAuthenticationDefaults.AuthenticationScheme);
    }

    [HttpPost("logout")]
    public async Task<IActionResult> LogoutAsync()
    {
        await HttpContext.SignOutAsync(CookieAuthenticationDefaults.AuthenticationScheme);
        return NoContent();
    }
}
