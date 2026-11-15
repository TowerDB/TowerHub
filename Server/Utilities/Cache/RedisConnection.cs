using StackExchange.Redis;

namespace Tower.Server.Utilities.Cache;

/// <summary>
/// The connection to Redis for the cache signals. There is none without a connection string, and the app runs without
/// Redis while it's down.
/// </summary>
public sealed class RedisConnection : IDisposable
{
    private readonly ILogger<RedisConnection> _logger;
    private readonly Task<ConnectionMultiplexer?> _connection;

    /// <summary>Whether there's a connection string.</summary>
    public bool IsConfigured { get; }

    /// <summary>The connection once it's made, or null without Redis, or if it couldn't be set up. It may be down: see <see cref="IsConnected"/>.</summary>
    public ConnectionMultiplexer? Multiplexer
    {
        get { return _connection is { IsCompletedSuccessfully: true, Result: ConnectionMultiplexer connection } ? connection : null; }
    }

    /// <summary>Whether Redis is reachable right now.</summary>
    public bool IsConnected
    {
        get { return Multiplexer is { IsConnected: true }; }
    }

    public RedisConnection(IConfiguration configuration, ILogger<RedisConnection> logger)
    {
        _logger = logger;
        string? redis = configuration.GetConnectionString("Redis");
        IsConfigured = !string.IsNullOrWhiteSpace(redis);
        _connection = IsConfigured ? Task.Run(() => ConnectAsync(redis!)) : Task.FromResult<ConnectionMultiplexer?>(null);
    }

    /// <summary>Completes once the connection is made, or at once without Redis. Requests never wait on it.</summary>
    public Task<ConnectionMultiplexer?> WhenReadyAsync()
    {
        return _connection;
    }

    public void Dispose()
    {
        Multiplexer?.Dispose();
    }

    private async Task<ConnectionMultiplexer?> ConnectAsync(string redis)
    {
        try
        {
            ConfigurationOptions options = ConfigurationOptions.Parse(redis);
            // Keeps retrying in the background, so Redis being down at boot only delays it.
            options.AbortOnConnectFail = false;
            return await ConnectionMultiplexer.ConnectAsync(options);
        }
        catch (Exception exception)
        {
            _logger.LogError(exception, "Couldn't set up Redis from its connection string, so each replica's caches work alone.");
            return null;
        }
    }
}
