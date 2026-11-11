using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.OAuth;
using Tower.Server.Accessors;
using Tower.Server.Models.Responses;

namespace Tower.Server.Utilities.Auth;

public static class DiscordSignIn
{
    /// <summary>
    /// Runs once Discord confirms who signed in. Saves the user and sends one with no username to their profile, then
    /// swaps Discord's claims for the user's <see cref="UserSession"/> alone, so the cookie holds nothing else and their role
    /// and ban are always read fresh from the database.
    /// </summary>
    public static async Task OnCreatingTicketAsync(OAuthCreatingTicketContext context)
    {
        DiscordProfile profile = DiscordProfile.From(context.User);
        UserAccessor users = context.HttpContext.RequestServices.GetRequiredService<UserAccessor>();
        UserSession session = await users.SignInAsync(profile, context.HttpContext.RequestAborted);

        // A new user has to choose a username, and the profile page is where they do.
        CurrentUser? current = await users.GetCurrentAsync(session.UserId, context.HttpContext.RequestAborted);
        if (current?.Username is null)
        {
            context.Properties.RedirectUri = "/profile";
        }

        context.Principal = session.ToPrincipal(context.Scheme.Name);
    }

    /// <summary>Cancelling at Discord comes back as a refusal. They return where they were, still signed out.</summary>
    public static Task OnAccessDeniedAsync(AccessDeniedContext context)
    {
        // The login action only lets a path on this site into the return address.
        context.Response.Redirect(context.ReturnUrl ?? "/");
        context.HandleResponse();
        return Task.CompletedTask;
    }
}
