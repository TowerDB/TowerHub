using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.DataProtection;
using Tower.Server.Utilities.Auth;

namespace Tower.Server.Utilities.Extensions;

public static class AuthenticationExtensions
{
    /// <summary>Adds the auth cookie and Discord sign-in.</summary>
    public static IServiceCollection AddTowerAuthentication(this IServiceCollection services, IConfiguration configuration)
    {
        services.AddDataProtection()
            .SetApplicationName("Tower")
            .PersistKeysToDbContext<TowerDbContext>();

        services.AddAuthentication(CookieAuthenticationDefaults.AuthenticationScheme)
            .AddCookie(options =>
            {
                options.Cookie.Name = "towerhub.auth";
                options.Cookie.SameSite = SameSiteMode.Lax;
                options.Cookie.SecurePolicy = CookieSecurePolicy.SameAsRequest;
                // The privacy policy states this lifetime.
                options.ExpireTimeSpan = TimeSpan.FromDays(14);
                options.SlidingExpiration = true;
                // The API answers with a status code rather than redirecting to a sign-in page.
                options.Events.OnSignedIn = context =>
                {
                    SignedInHint.Set(context.Response);
                    return Task.CompletedTask;
                };
                options.Events.OnSigningOut = context =>
                {
                    SignedInHint.Clear(context.Response);
                    return Task.CompletedTask;
                };
                options.Events.OnRedirectToLogin = context =>
                {
                    context.Response.StatusCode = StatusCodes.Status401Unauthorized;
                    return Task.CompletedTask;
                };
                options.Events.OnRedirectToAccessDenied = context =>
                {
                    context.Response.StatusCode = StatusCodes.Status403Forbidden;
                    return Task.CompletedTask;
                };
            })
            .AddDiscord(options =>
            {
                options.ClientId = configuration["Discord:ClientId"]!;
                options.ClientSecret = configuration["Discord:ClientSecret"]!;
                // Under /api, so the Vite proxy forwards it and the client fallback doesn't answer it.
                options.CallbackPath = "/api/auth/discord/callback";
                // Someone who has approved TowerHub before goes straight through, without Discord asking again.
                options.Prompt = "none";
                // Discord sends the browser back with a top-level GET, which Lax cookies survive, even over http on localhost.
                options.CorrelationCookie.SameSite = SameSiteMode.Lax;
                options.CorrelationCookie.SecurePolicy = CookieSecurePolicy.SameAsRequest;
                options.Events.OnCreatingTicket = DiscordSignIn.OnCreatingTicketAsync;
                options.Events.OnAccessDenied = DiscordSignIn.OnAccessDeniedAsync;
            });

        return services;
    }
}
