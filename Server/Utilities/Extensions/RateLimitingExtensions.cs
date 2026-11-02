using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using System.Threading.RateLimiting;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace Tower.Server.Utilities.Extensions;

public static class RateLimitingExtensions
{
    private const int DefaultBurst = 10;
    private const int DefaultRefillSeconds = 3;
    private const int DefaultReadsPerMinute = 300;
    private const int DefaultSearchesPerMinute = 120;
    private const int SegmentsPerMinute = 6;
    private const string BotKeyHeader = "X-Bot-Key";
    // No wait time and no Retry-After, so no one learns how long a block lasts.
    private const string TooFast = "You're doing that too fast. Please try again later.";

    /// <summary>
    /// Limits writes (anything but GET, HEAD, OPTIONS and TRACE) per signed-in user, or per address when signed out, and reads
    /// of the API per address. A search counts against the reads' limit and its own, lower one, as it costs the most.
    /// The Discord bot reads from one address for every server it's in, so a request carrying the configured
    /// <c>RateLimit:Reads:BotKey</c> in <c>X-Bot-Key</c> isn't counted. With no key set, nobody is exempt.
    /// </summary>
    public static IServiceCollection AddRateLimiting(this IServiceCollection services, IConfiguration configuration)
    {
        int burst = configuration.GetValue("RateLimit:Writes:Burst", DefaultBurst);
        int refillSeconds = configuration.GetValue("RateLimit:Writes:RefillSeconds", DefaultRefillSeconds);
        int readsPerMinute = configuration.GetValue("RateLimit:Reads:PerMinute", DefaultReadsPerMinute);
        int searchesPerMinute = configuration.GetValue("RateLimit:Reads:SearchesPerMinute", DefaultSearchesPerMinute);

        byte[] botKeyHash = SHA256.HashData(Encoding.UTF8.GetBytes(configuration["RateLimit:Reads:BotKey"] ?? string.Empty));
        bool hasBotKey = !string.IsNullOrEmpty(configuration["RateLimit:Reads:BotKey"]);

        services.AddRateLimiter(options =>
        {
            options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
            options.GlobalLimiter = PartitionedRateLimiter.CreateChained(
                PartitionedRateLimiter.Create<HttpContext, string>(context => PartitionWrite(context, burst, refillSeconds)),
                PartitionedRateLimiter.Create<HttpContext, string>(context => PartitionRead(context, "reads", readsPerMinute, (request) => IsApiRead(request) && !IsFromBot(request, botKeyHash, hasBotKey))),
                PartitionedRateLimiter.Create<HttpContext, string>(context => PartitionRead(context, "searches", searchesPerMinute, (request) => IsSearch(request) && !IsFromBot(request, botKeyHash, hasBotKey))));
            options.OnRejected = async (context, cancellationToken) =>
            {
                ProblemDetails problem = new() { Status = StatusCodes.Status429TooManyRequests, Detail = TooFast };
                await context.HttpContext.Response.WriteAsJsonAsync(problem, options: null, contentType: "application/problem+json", cancellationToken);
            };
        });

        return services;
    }

    private static RateLimitPartition<string> PartitionWrite(HttpContext context, int burst, int refillSeconds)
    {
        if (IsRead(context))
        {
            return RateLimitPartition.GetNoLimiter("writes");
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
    }

    /// <summary>By address even when signed in, as reads cost the same to a signed-in user and a script can sign in too.</summary>
    private static RateLimitPartition<string> PartitionRead(HttpContext context, string kind, int perMinute, Func<HttpContext, bool> applies)
    {
        if (!applies(context))
        {
            return RateLimitPartition.GetNoLimiter(kind);
        }

        return RateLimitPartition.GetSlidingWindowLimiter($"{kind}:{context.Connection.RemoteIpAddress}", _ => new SlidingWindowRateLimiterOptions
        {
            PermitLimit = perMinute,
            Window = TimeSpan.FromMinutes(1),
            SegmentsPerWindow = SegmentsPerMinute,
            QueueLimit = 0,
        });
    }

    private static bool IsFromBot(HttpContext context, byte[] botKeyHash, bool hasBotKey)
    {
        string? sent = context.Request.Headers[BotKeyHeader];
        if (!hasBotKey || string.IsNullOrEmpty(sent))
        {
            return false;
        }

        // Hashed so the comparison takes the same time whatever the length or the first wrong character.
        return CryptographicOperations.FixedTimeEquals(SHA256.HashData(Encoding.UTF8.GetBytes(sent)), botKeyHash);
    }

    private static bool IsRead(HttpContext context)
    {
        string method = context.Request.Method;
        return HttpMethods.IsGet(method) || HttpMethods.IsHead(method) || HttpMethods.IsOptions(method) || HttpMethods.IsTrace(method);
    }

    /// <summary>
    /// Only the API's reads: the client's files are static, and Railway's health check asks from inside it. The page itself
    /// isn't counted either, though an address like /guides/{slug} looks its slug up.
    /// </summary>
    private static bool IsApiRead(HttpContext context)
    {
        PathString path = context.Request.Path;
        return IsRead(context) && path.StartsWithSegments("/api") && !path.StartsWithSegments("/api/health");
    }

    /// <summary>A list narrowed by a search of its names, or the site-wide search. Both match with a LIKE no index answers.</summary>
    private static bool IsSearch(HttpContext context)
    {
        return IsApiRead(context)
            && (context.Request.Path.StartsWithSegments("/api/system/search") || !string.IsNullOrWhiteSpace(context.Request.Query["search"]));
    }
}
