using Tower.Server.Accessors;
using Tower.Server.Enums;
using Tower.Server.Models.Histories;
using Tower.Server.Models.Responses;
using Tower.Server.Utilities.Changelogs;
using Tower.Server.Utilities.Extensions;

namespace Tower.Server.Utilities.Cache;

/// <summary>
/// Holds the game data in memory. It goes cold four hours after it last checked the Arkheron API for a new build, and
/// the next request checks again. A new build is imported as a patch and the data reloaded; otherwise the data stays.
/// Replicas check on their own clocks. The one that imports tells the others (<see cref="CacheSignals"/>); one that misses
/// it reloads at its next check, on seeing a later patch in the database.
/// </summary>
public class GameDataCache
{
    private static readonly TimeSpan CheckAfter = TimeSpan.FromHours(4);

    private readonly IServiceScopeFactory _scopes;
    private readonly TimeProvider _time;
    private readonly ILogger<GameDataCache> _logger;
    private readonly CacheSignals _signals;
    private readonly Lock _lock = new();
    private Task<GameData>? _data;
    private DateTimeOffset? _checkedAt;

    public GameDataCache(IServiceScopeFactory scopes, TimeProvider time, ILogger<GameDataCache> logger, CacheSignals signals)
    {
        _scopes = scopes;
        _time = time;
        _logger = logger;
        _signals = signals;
        signals.Subscribe(Drop);
    }

    /// <summary>With bypassCheck, a cold cache isn't rechecked against the Arkheron API, so navbar search never waits on it.</summary>
    public async Task<GameData> GetAsync(CancellationToken cancellationToken, bool bypassCheck = false)
    {
        Task<GameData> data;
        lock (_lock)
        {
            DateTimeOffset now = _time.GetUtcNow();
            if (!bypassCheck && (_checkedAt is not DateTimeOffset checkedAt || now - checkedAt >= CheckAfter))
            {
                // Marked as checked now, so requests that arrive during the check wait for it rather than start another.
                _checkedAt = now;
                Task<GameData>? current = _data;
                _data = Task.Run(() => CheckForNewBuildAsync(current));
            }
            else if (_data is null)
            {
                _data = Task.Run(LoadAsync);
            }

            data = _data;
        }

        try
        {
            return await data.WaitAsync(cancellationToken);
        }
        catch when (data.IsFaulted)
        {
            // Let the next request load the data again, rather than repeating the failure until the cache goes cold.
            lock (_lock)
            {
                if (_data == data)
                {
                    _data = null;
                }
            }

            throw;
        }
    }

    /// <summary>Makes the cache cold, so the next request checks the Arkheron API and reloads the data.</summary>
    public void Invalidate()
    {
        lock (_lock)
        {
            _data = null;
            _checkedAt = null;
        }
    }

    private void Drop(CacheSignal signal)
    {
        lock (_lock)
        {
            if (signal.Kind == CacheSignalKind.GameData)
            {
                // Another replica imported, so the next request only reloads.
                _data = null;
            }
            else if (signal.Kind == CacheSignalKind.Everything)
            {
                // The next check reloads if a patch was imported meanwhile.
                _checkedAt = null;
            }
        }
    }

    // Every request waiting on these shares them, so no one request's cancellation stops them.
    // Reloads if this check or another replica imported a new build; otherwise hands back the cached data.
    private async Task<GameData> CheckForNewBuildAsync(Task<GameData>? current)
    {
        bool imported = await TryImportNewBuildAsync();
        if (!imported && current is { IsFaulted: false, IsCanceled: false })
        {
            GameData cached = await current;
            if (await IsLatestAsync(cached))
            {
                return cached;
            }
        }

        GameData data = await LoadAsync();
        if (imported)
        {
            _signals.Publish(CacheSignalKind.GameData);
            _ = Task.Run(() => AnnounceAsync(data));
        }

        return data;
    }

    private async Task<bool> IsLatestAsync(GameData data)
    {
        await using AsyncServiceScope scope = _scopes.CreateAsyncScope();
        string latest = await scope.ServiceProvider.GetRequiredService<HistoryAccessor>().GetLatestVersionAsync(CancellationToken.None);
        return string.Equals(latest, data.Version, StringComparison.OrdinalIgnoreCase);
    }

    private async Task AnnounceAsync(GameData data)
    {
        try
        {
            await using AsyncServiceScope scope = _scopes.CreateAsyncScope();
            DiscordClient discord = scope.ServiceProvider.GetRequiredService<DiscordClient>();
            if (!discord.IsConfigured)
            {
                return;
            }

            foreach (string message in DiscordChangelog.Build(data.Version, data.EternalChangelogsBySlug.Values.Concat(data.ItemChangelogsBySlug.Values)))
            {
                await discord.PostAsync(message, CancellationToken.None);
            }
        }
        catch (Exception exception)
        {
            _logger.LogWarning(exception, "Couldn't post the changes in patch {Version} to Discord.", data.Version);
        }
    }

    private async Task<bool> TryImportNewBuildAsync()
    {
        try
        {
            await using AsyncServiceScope scope = _scopes.CreateAsyncScope();
            return await scope.ServiceProvider.GetRequiredService<ArkheronImporter>().ImportNewBuildAsync(CancellationToken.None);
        }
        catch (HttpRequestException exception)
        {
            _logger.LogWarning(exception, "Couldn't reach the Arkheron API to check for a new build. Checking again in {CheckAfter}.", CheckAfter);
            return false;
        }
        catch (TaskCanceledException exception)
        {
            _logger.LogWarning(exception, "The Arkheron API timed out during the check for a new build. Checking again in {CheckAfter}.", CheckAfter);
            return false;
        }
        catch (Exception exception)
        {
            _logger.LogError(exception, "Couldn't import the Arkheron API's new build. Checking again in {CheckAfter}.", CheckAfter);
            return false;
        }
    }

    private async Task<GameData> LoadAsync()
    {
        await using AsyncServiceScope scope = _scopes.CreateAsyncScope();
        IServiceProvider services = scope.ServiceProvider;

        List<EternalDetails> eternals = await services.GetRequiredService<EternalAccessor>().GetAllAsync(CancellationToken.None);
        List<ItemDetails> items = await services.GetRequiredService<ItemAccessor>().GetAllActiveAsync(CancellationToken.None);
        List<MechanicDetails> mechanics = await services.GetRequiredService<MechanicAccessor>().GetAllAsync(CancellationToken.None);
        GameHistory history = await services.GetRequiredService<HistoryAccessor>().GetHistoryAsync(CancellationToken.None);

        return new GameData(
            history.Patches.LastOrDefault()?.Version ?? "",
            eternals,
            history.ToEternalChangelogs(),
            items,
            history.ToItemChangelogs(),
            mechanics,
            new GameTimeline(history));
    }
}
