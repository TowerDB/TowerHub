using Microsoft.AspNetCore.Mvc;
using Tower.Server.Utilities.Auth;

namespace Tower.Server.Utilities.Extensions;

public static class ApiAccessExtensions
{
    private const string FetchSiteHeader = "Sec-Fetch-Site";
    private const string SameOrigin = "same-origin";
    private const string NotAllowed = "This request isn't allowed.";

    /// <summary>
    /// When <c>Api:RestrictAccess</c> is on, answers 403 to an API request unless a browser says this site's own page made
    /// it, or it's a read carrying the bot's key. Only a deterrent: anything but a browser can send any header it likes.
    /// </summary>
    public static IApplicationBuilder UseApiAccessRestriction(this WebApplication app)
    {
        if (!app.Configuration.GetValue<bool>("Api:RestrictAccess"))
        {
            return app;
        }

        BotKey botKey = new(app.Configuration);
        return app.Use(async (context, next) =>
        {
            if (IsAllowed(context.Request, botKey))
            {
                await next(context);
            }
            else
            {
                context.Response.StatusCode = StatusCodes.Status403Forbidden;
                ProblemDetails problem = new() { Status = StatusCodes.Status403Forbidden, Detail = NotAllowed };
                await context.Response.WriteAsJsonAsync(problem, options: null, contentType: "application/problem+json", context.RequestAborted);
            }
        });
    }

    private static bool IsAllowed(HttpRequest request, BotKey botKey)
    {
        PathString path = request.Path;
        // Railway checks health itself, and sign-in is a page navigation, which a visitor can start from anywhere.
        if (!path.StartsWithSegments("/api") || path.StartsWithSegments("/api/health") || path.StartsWithSegments("/api/auth/discord"))
        {
            return true;
        }

        // Browsers set this themselves, and a page's scripts can't change it.
        if (request.Headers[FetchSiteHeader] == SameOrigin)
        {
            return true;
        }

        bool isRead = HttpMethods.IsGet(request.Method) || HttpMethods.IsHead(request.Method);
        return isRead && botKey.IsSentBy(request);
    }
}
