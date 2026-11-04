using AspNet.Security.OpenId;
using Microsoft.AspNetCore.Authentication;
using Tower.Server.Accessors;
using Tower.Server.Models.Responses;

namespace Tower.Server.Utilities.Auth;

public static class SteamSignIn
{
    /// <summary>
    /// Runs once Steam confirms who signed in. Saves the user and sends one with no username to their profile, then
    /// swaps Steam's claims for the user's <see cref="UserSession"/> alone, so the cookie holds nothing else and their role
    /// and ban are always read fresh from the database.
    /// </summary>
    public static async Task OnAuthenticatedAsync(OpenIdAuthenticatedContext context)
    {
        SteamProfile profile = SteamProfile.From(context.Identifier, context.UserPayload);
        UserAccessor users = context.HttpContext.RequestServices.GetRequiredService<UserAccessor>();
        UserSession session = await users.SignInAsync(profile, context.HttpContext.RequestAborted);

        // A new user has to choose a username, and the profile page is where they do.
        CurrentUser? current = await users.GetCurrentAsync(session.UserId, context.HttpContext.RequestAborted);
        if (current?.Username is null)
        {
            context.Ticket.Properties.RedirectUri = "/profile";
        }

        context.Ticket = new AuthenticationTicket(session.ToPrincipal(context.Scheme.Name), context.Ticket.Properties, context.Scheme.Name);
    }
}
