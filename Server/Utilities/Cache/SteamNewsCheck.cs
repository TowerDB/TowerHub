namespace Tower.Server.Utilities.Cache;

/// <summary>
/// Checks Steam for new announcements once 30 minutes have passed, on demand, and imports them before the news is read.
/// Requests during a check wait for it. Each replica checks on its own clock.
/// </summary>
public class SteamNewsCheck(IServiceScopeFactory scopes, TimeProvider time, ILogger<SteamNewsCheck> logger, ContentCache contentCache)
{
    private static readonly TimeSpan CheckAfter = TimeSpan.FromMinutes(30);

    private readonly Lock _lock = new();
    private Task? _check;
    private DateTimeOffset _checkedAt;

    /// <summary>Checks Steam if it's time, and waits for a check underway. When Steam can't be read, the news stays as it was until the next check.</summary>
    public async Task WaitAsync(CancellationToken cancellationToken)
    {
        Task check;
        lock (_lock)
        {
            DateTimeOffset now = time.GetUtcNow();
            if (_check is null || now - _checkedAt >= CheckAfter)
            {
                _checkedAt = now;
                _check = Task.Run(ImportAsync);
            }

            check = _check;
        }

        await check.WaitAsync(cancellationToken);
    }

    /// <summary>Makes the next request for the news check Steam.</summary>
    public void Invalidate()
    {
        lock (_lock)
        {
            _check = null;
        }
    }

    // Every request waiting on it shares it, so no one request's cancellation stops it. It never throws, so a failed check
    // leaves the requests waiting on it to read the news as it was.
    private async Task ImportAsync()
    {
        try
        {
            await using AsyncServiceScope scope = scopes.CreateAsyncScope();
            List<string> changed = await scope.ServiceProvider.GetRequiredService<SteamNewsImporter>().ImportAsync(CancellationToken.None);
            foreach (string slug in changed)
            {
                contentCache.RemoveArticle(slug);
            }
        }
        catch (HttpRequestException exception)
        {
            logger.LogWarning(exception, "Couldn't reach Steam to check for news. Checking again in {CheckAfter}.", CheckAfter);
        }
        catch (TaskCanceledException exception)
        {
            logger.LogWarning(exception, "Steam timed out during the check for news. Checking again in {CheckAfter}.", CheckAfter);
        }
        catch (Exception exception)
        {
            logger.LogError(exception, "Couldn't import the news from Steam. Checking again in {CheckAfter}.", CheckAfter);
        }
    }
}
