using Tower.Server.Accessors;
using Tower.Server.Models.Histories;
using Tower.Server.Models.Responses;
using Tower.Server.Utilities.Changelogs;
using Tower.Server.Utilities.Extensions;

namespace Tower.Server.Utilities.Cache;

/// <summary>
/// Holds the game data in memory. It goes cold four hours after it last checked the Arkheron API for a new build, and
/// the next request checks again. A new build is imported as a patch and the data reloaded; otherwise the data stays.
/// </summary>
public class GameDataCache(IServiceScopeFactory scopes, TimeProvider time, ILogger<GameDataCache> logger)
{
    private static readonly TimeSpan CheckAfter = TimeSpan.FromHours(4);

    private readonly Lock _lock = new();
    private Task<GameData>? _data;
    private DateTimeOffset? _checkedAt;

    /// <summary>With bypassCheck, a cold cache isn't rechecked against the Arkheron API, so navbar search never waits on it.</summary>
    public async Task<GameData> GetAsync(CancellationToken cancellationToken, bool bypassCheck = false)
    {
        Task<GameData> data;
        lock (_lock)
        {
            DateTimeOffset now = time.GetUtcNow();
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

    // Every request waiting on these shares them, so no one request's cancellation stops them.
    // Reloads the data only if the check imported a new build. Otherwise it hands back the data already cached.
    private async Task<GameData> CheckForNewBuildAsync(Task<GameData>? current)
    {
        bool imported = await TryImportNewBuildAsync();
        if (!imported && current is { IsFaulted: false, IsCanceled: false })
        {
            return await current;
        }

        GameData data = await LoadAsync();
        if (imported)
        {
            _ = Task.Run(() => AnnounceAsync(data));
        }

        return data;
    }

    private async Task AnnounceAsync(GameData data)
    {
        try
        {
            await using AsyncServiceScope scope = scopes.CreateAsyncScope();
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
            logger.LogWarning(exception, "Couldn't post the changes in patch {Version} to Discord.", data.Version);
        }
    }

    // Importing is switched off while the API's next build (new upgradeInfo, no levelMask or eternal name) is worked out.
    // Restore the commented body below, and make this async again, to turn it back on.
    private Task<bool> TryImportNewBuildAsync()
    {
        return Task.FromResult(false);

        // try
        // {
        //     await using AsyncServiceScope scope = scopes.CreateAsyncScope();
        //     return await scope.ServiceProvider.GetRequiredService<ArkheronImporter>().ImportNewBuildAsync(CancellationToken.None);
        // }
        // catch (HttpRequestException exception)
        // {
        //     logger.LogWarning(exception, "Couldn't reach the Arkheron API to check for a new build. Checking again in {CheckAfter}.", CheckAfter);
        //     return false;
        // }
        // catch (TaskCanceledException exception)
        // {
        //     logger.LogWarning(exception, "The Arkheron API timed out during the check for a new build. Checking again in {CheckAfter}.", CheckAfter);
        //     return false;
        // }
        // catch (Exception exception)
        // {
        //     logger.LogError(exception, "Couldn't import the Arkheron API's new build. Checking again in {CheckAfter}.", CheckAfter);
        //     return false;
        // }
    }

    private async Task<GameData> LoadAsync()
    {
        await using AsyncServiceScope scope = scopes.CreateAsyncScope();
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
