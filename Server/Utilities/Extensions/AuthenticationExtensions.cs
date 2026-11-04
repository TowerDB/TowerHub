using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.DataProtection;
using Tower.Server.Utilities.Auth;

namespace Tower.Server.Utilities.Extensions;

public static class AuthenticationExtensions
{
    /// <summary>Adds the auth cookie and Steam sign-in.</summary>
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
            .AddSteam(options =>
            {
                // Without a key, sign-in still works, but users get a placeholder name and no avatar.
                options.ApplicationKey = configuration["Steam:ApplicationKey"];
                // Under /api, so the Vite proxy forwards it and the client fallback doesn't answer it.
                options.CallbackPath = "/api/auth/steam/callback";
                // Steam sends the browser back with a top-level GET, which Lax cookies survive, even over http on localhost.
                options.CorrelationCookie.SameSite = SameSiteMode.Lax;
                options.CorrelationCookie.SecurePolicy = CookieSecurePolicy.SameAsRequest;
                options.Events.OnAuthenticated = SteamSignIn.OnAuthenticatedAsync;
            });

        return services;
    }
}
