using System.Security.Claims;
using System.Threading.RateLimiting;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace Tower.Server.Utilities.Extensions;

public static class RateLimitingExtensions
{
    private const int DefaultBurst = 10;
    private const int DefaultRefillSeconds = 3;
    // No wait time and no Retry-After, so no one learns how long a block lasts.
    private const string TooFast = "You're doing that too fast. Please try again later.";

    /// <summary>Limits writes (anything but GET, HEAD, OPTIONS and TRACE) per signed-in user, or per address when signed out.</summary>
    public static IServiceCollection AddRateLimiting(this IServiceCollection services, IConfiguration configuration)
    {
        int burst = configuration.GetValue("RateLimit:Writes:Burst", DefaultBurst);
        int refillSeconds = configuration.GetValue("RateLimit:Writes:RefillSeconds", DefaultRefillSeconds);

        services.AddRateLimiter(options =>
        {
            options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
            options.GlobalLimiter = PartitionedRateLimiter.Create<HttpContext, string>(context =>
            {
                string method = context.Request.Method;
                if (HttpMethods.IsGet(method) || HttpMethods.IsHead(method) || HttpMethods.IsOptions(method) || HttpMethods.IsTrace(method))
                {
                    return RateLimitPartition.GetNoLimiter("reads");
                }

                // Runs after authentication, so a signed-in user's writes count together whatever address they come from.
                string? userId = context.User.FindFirstValue(ClaimTypes.NameIdentifier);
                string key = userId is null ? $"ip:{context.Connection.RemoteIpAddress}" : $"user:{userId}";
                return RateLimitPartition.GetTokenBucketLimiter(key, _ => new TokenBucketRateLimiterOptions
                {
                    TokenLimit = burst,
                    TokensPerPeriod = 1,
                    ReplenishmentPeriod = TimeSpan.FromSeconds(refillSeconds),
                    QueueLimit = 0,
                });
            });
            options.OnRejected = async (context, cancellationToken) =>
            {
                ProblemDetails problem = new() { Status = StatusCodes.Status429TooManyRequests, Detail = TooFast };
                await context.HttpContext.Response.WriteAsJsonAsync(problem, options: null, contentType: "application/problem+json", cancellationToken);
            };
        });

        return services;
    }
}
