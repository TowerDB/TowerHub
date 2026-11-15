namespace Tower.Server.Utilities.Cache;

/// <summary>
/// Every <see cref="CacheSignals.HeartbeatInterval"/>: starts the cache signals listening once Redis is up, sends the
/// heartbeat (resubscribing if it isn't heard back), and alerts Discord when Redis is down or back.
/// </summary>
public sealed class RedisMonitor(
    RedisConnection redis,
    CacheSignals signals,
    IServiceScopeFactory scopes,
    TimeProvider time,
    ILogger<RedisMonitor> logger) : BackgroundService
{
    /// <summary>A reconnect in seconds, such as a Redis restart, isn't worth a message.</summary>
    private static readonly TimeSpan DownAlertAfter = TimeSpan.FromMinutes(2);
    /// <summary>A subscription that keeps going deaf would otherwise post at every heartbeat.</summary>
    private static readonly TimeSpan DeafAlertEvery = TimeSpan.FromHours(1);

    private readonly SemaphoreSlim _tick = new(1, 1);
    private DateTimeOffset? _downSince;
    private DateTimeOffset? _lastDeafAlert;
    private bool _downAlerted;

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        while (!stoppingToken.IsCancellationRequested)
        {
            try
            {
                await TickAsync(stoppingToken);
                await Task.Delay(CacheSignals.HeartbeatInterval, time, stoppingToken);
            }
            catch (OperationCanceledException)
            {
                return;
            }
            catch (Exception exception)
            {
                logger.LogError(exception, "Couldn't check on Redis. Trying again at the next heartbeat.");
                await Task.Delay(CacheSignals.HeartbeatInterval, time, stoppingToken);
            }
        }
    }

    /// <summary>One round of checks. Public so tests can run one at a time.</summary>
    public async Task TickAsync(CancellationToken cancellationToken = default)
    {
        await _tick.WaitAsync(cancellationToken);
        try
        {
            DateTimeOffset now = time.GetUtcNow();
            if (redis.IsConfigured)
            {
                await CheckRedisAsync(now);
            }
        }
        finally
        {
            _tick.Release();
        }
    }

    private async Task CheckRedisAsync(DateTimeOffset now)
    {
        if (!redis.IsConnected)
        {
            _downSince ??= now;
            if (!_downAlerted && now - _downSince.Value >= DownAlertAfter)
            {
                _downAlerted = true;
                await AlertAsync($":warning: Redis has been unreachable for {DownAlertAfter.TotalMinutes:0} minutes, so cache changes aren't reaching the other replicas.");
            }

            return;
        }

        if (_downSince is DateTimeOffset since)
        {
            if (_downAlerted)
            {
                await AlertAsync($":white_check_mark: Redis is reachable again after {(now - since).TotalMinutes:0} minutes.");
            }

            _downSince = null;
            _downAlerted = false;
        }

        if (!await signals.EnsureListeningAsync())
        {
            return;
        }

        if (signals.IsDeaf)
        {
            logger.LogWarning("This replica stopped hearing cache signals, including its own heartbeat. Subscribing again.");
            await signals.ResubscribeAsync();
            if (_lastDeafAlert is null || now - _lastDeafAlert >= DeafAlertEvery)
            {
                _lastDeafAlert = now;
                await AlertAsync(":warning: A replica stopped hearing cache signals while Redis looked fine, and subscribed again. Its caches were dropped.");
            }
        }

        signals.Heartbeat();
    }

    private async Task AlertAsync(string message)
    {
        logger.LogWarning("{Message}", message);
        await using AsyncServiceScope scope = scopes.CreateAsyncScope();
        await scope.ServiceProvider.GetRequiredService<DiscordClient>().NotifyAsync($"{message} (replica {signals.Id.ToString()[..8]})", CancellationToken.None);
    }
}
