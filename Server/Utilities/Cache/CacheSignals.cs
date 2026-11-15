using System.Text.Json;
using StackExchange.Redis;
using Tower.Server.Enums;

namespace Tower.Server.Utilities.Cache;

/// <summary>
/// Tells the other replicas what this one changed, so they drop it, over Redis (<see cref="RedisConnection"/>). Redis keeps
/// nothing for a disconnected replica, so each gets <see cref="CacheSignalKind.Everything"/> whenever it starts listening.
/// <see cref="RedisMonitor"/> keeps it listening.
/// </summary>
public sealed class CacheSignals
{
    /// <summary>How often a replica says it's there.</summary>
    public static readonly TimeSpan HeartbeatInterval = TimeSpan.FromSeconds(15);

    /// <summary>How long without hearing its own heartbeat before this replica counts as not hearing.</summary>
    public static readonly TimeSpan Silence = HeartbeatInterval * 3;

    private static readonly RedisChannel Channel = RedisChannel.Literal("tower:cache");

    private readonly RedisConnection _redis;
    private readonly TimeProvider _time;
    private readonly ILogger<CacheSignals> _logger;
    private readonly Lock _lock = new();
    private readonly SemaphoreSlim _subscribing = new(1, 1);
    private List<Action<CacheSignal>> _handlers = [];
    private bool _isListening;
    private bool _watchesRestores;
    private DateTimeOffset _heardSelfAt;

    private sealed record Message(CacheSignalKind Kind, string? Key, Guid Sender);

    /// <summary>Tells this replica's messages from the others', and one replica from another in the logs.</summary>
    public Guid Id { get; } = Guid.NewGuid();

    /// <summary>Whether this replica is subscribed. False until Redis is up and <see cref="EnsureListeningAsync"/> has succeeded.</summary>
    public bool IsListening
    {
        get
        {
            lock (_lock)
            {
                return _isListening;
            }
        }
    }

    /// <summary>Subscribed, but its own heartbeat hasn't come back for a while: the subscription has gone quiet without a disconnect.</summary>
    public bool IsDeaf
    {
        get
        {
            lock (_lock)
            {
                return _isListening && _time.GetUtcNow() - _heardSelfAt >= Silence;
            }
        }
    }

    public CacheSignals(RedisConnection redis, TimeProvider time, ILogger<CacheSignals> logger)
    {
        _redis = redis;
        _time = time;
        _logger = logger;
    }

    /// <summary>The handler runs for each signal from another replica, never for this one's own.</summary>
    public void Subscribe(Action<CacheSignal> handler)
    {
        lock (_lock)
        {
            _handlers = [.. _handlers, handler];
        }
    }

    /// <summary>Never waits for Redis. A signal that can't be sent is dropped, and the others' caches expire on their own.</summary>
    public void Publish(CacheSignalKind kind, string? key = null)
    {
        if (_redis.IsConfigured)
        {
            Send(kind, key);
        }
    }

    /// <summary>Says this replica is there. It should hear it back, which is how a deaf subscription shows.</summary>
    public void Heartbeat()
    {
        if (_redis.IsConfigured)
        {
            Send(CacheSignalKind.Heartbeat, null);
        }
    }

    /// <summary>Subscribes once Redis is reachable and returns whether it's listening. Never throws; asked again until it works.</summary>
    public async Task<bool> EnsureListeningAsync()
    {
        if (IsListening)
        {
            return true;
        }

        ConnectionMultiplexer? connection = await _redis.WhenReadyAsync();
        if (connection is not { IsConnected: true })
        {
            return false;
        }

        await _subscribing.WaitAsync();
        try
        {
            if (IsListening)
            {
                return true;
            }

            WatchRestores(connection);
            ISubscriber subscriber = connection.GetSubscriber();
            // Clears a quiet subscription, which would otherwise handle each message twice beside the new one.
            await subscriber.UnsubscribeAsync(Channel);
            await subscriber.SubscribeAsync(Channel, (_, value) => Receive(value));
            lock (_lock)
            {
                _isListening = true;
                _heardSelfAt = _time.GetUtcNow();
            }

            // Whatever was cached before this replica could hear the others may have changed since.
            Raise(new CacheSignal(CacheSignalKind.Everything, null));
            return true;
        }
        catch (Exception exception) when (exception is RedisException or TimeoutException)
        {
            _logger.LogWarning(exception, "Couldn't listen for cache signals yet, so this replica's caches won't hear of changes made on the others. Trying again shortly.");
            return false;
        }
        finally
        {
            _subscribing.Release();
        }
    }

    /// <summary>Subscribes again, for a subscription that went deaf.</summary>
    public async Task<bool> ResubscribeAsync()
    {
        lock (_lock)
        {
            _isListening = false;
        }

        return await EnsureListeningAsync();
    }

    private void Send(CacheSignalKind kind, string? key)
    {
        if (_redis.Multiplexer is not { IsConnected: true } connection)
        {
            return;
        }

        try
        {
            string message = JsonSerializer.Serialize(new Message(kind, key, Id));
            connection.GetSubscriber().Publish(Channel, message, CommandFlags.FireAndForget);
        }
        catch (RedisException exception)
        {
            _logger.LogWarning(exception, "Couldn't tell the other replicas about {Kind} {Key}.", kind, key);
        }
    }

    private void WatchRestores(ConnectionMultiplexer connection)
    {
        lock (_lock)
        {
            if (_watchesRestores)
            {
                return;
            }

            _watchesRestores = true;
        }

        connection.ConnectionRestored += (_, restored) =>
        {
            if (restored.ConnectionType == ConnectionType.Subscription)
            {
                Raise(new CacheSignal(CacheSignalKind.Everything, null));
            }
        };
    }

    private void Receive(RedisValue value)
    {
        Message? message;
        try
        {
            message = JsonSerializer.Deserialize<Message>((string)value!);
        }
        catch (JsonException exception)
        {
            _logger.LogWarning(exception, "Ignored a cache signal that couldn't be read.");
            return;
        }

        if (message is null)
        {
            return;
        }

        if (message.Kind == CacheSignalKind.Heartbeat)
        {
            if (message.Sender == Id)
            {
                lock (_lock)
                {
                    _heardSelfAt = _time.GetUtcNow();
                }
            }
        }
        else if (message.Sender != Id)
        {
            Raise(new CacheSignal(message.Kind, message.Key));
        }
    }

    private void Raise(CacheSignal signal)
    {
        List<Action<CacheSignal>> handlers;
        lock (_lock)
        {
            handlers = _handlers;
        }

        foreach (Action<CacheSignal> handler in handlers)
        {
            handler(signal);
        }
    }
}
