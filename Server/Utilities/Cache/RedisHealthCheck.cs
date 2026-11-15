using Microsoft.Extensions.Diagnostics.HealthChecks;

namespace Tower.Server.Utilities.Cache;

/// <summary>Degraded, never Unhealthy, when Redis is configured but not working: Railway restarts a replica on an error status, which wouldn't fix Redis.</summary>
public sealed class RedisHealthCheck(RedisConnection redis, CacheSignals signals) : IHealthCheck
{
    public Task<HealthCheckResult> CheckHealthAsync(HealthCheckContext context, CancellationToken cancellationToken = default)
    {
        HealthCheckResult result;
        if (!redis.IsConfigured)
        {
            result = HealthCheckResult.Healthy("Redis isn't configured.");
        }
        else if (!redis.IsConnected)
        {
            result = HealthCheckResult.Degraded("Redis is unreachable.");
        }
        else if (!signals.IsListening || signals.IsDeaf)
        {
            result = HealthCheckResult.Degraded("This replica isn't hearing cache signals.");
        }
        else
        {
            result = HealthCheckResult.Healthy();
        }

        return Task.FromResult(result);
    }
}
