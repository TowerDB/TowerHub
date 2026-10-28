using Tower.Server.Models.Responses;

namespace Tower.Server.Utilities.Cache;

/// <summary>
/// Keeps the news in step with Arkheron's announcements on Steam, without a background job. A request for the news checks
/// Steam once 30 minutes have passed since the last check, and imports anything new before it reads. Requests that arrive
/// during a check wait for it rather than start another. It also holds the 10 most recently read articles, each for 24
/// hours at most (see <see cref="LruCache{TKey, TValue}"/>, under <c>Cache:News</c>), with CanEdit false, as it depends
/// on who is reading. An import or edit that changes a cached article drops it, as does deleting it.
/// </summary>
public class NewsCache(IServiceScopeFactory scopes, TimeProvider time, ILogger<NewsCache> logger, IConfiguration configuration)
{
    private static readonly TimeSpan CheckAfter = TimeSpan.FromMinutes(30);

    private readonly Lock _lock = new();
    private readonly LruCache<string, NewsArticleDetails> _articles = new(time, configuration, "News", 10, 24, StringComparer.OrdinalIgnoreCase);
    private Task? _check;
    private DateTimeOffset _checkedAt;

    public NewsArticleDetails? GetArticle(string slug)
    {
        return _articles.Get(slug);
    }

    public void SetArticle(NewsArticleDetails article)
    {
        _articles.Set(article.Slug, article);
    }

    public void RemoveArticle(string slug)
    {
        _articles.Remove(slug);
    }

    /// <summary>Checks Steam if it's time, and waits for a check underway. When Steam can't be read, the news stays as it was until the next check.</summary>
    public async Task WaitForCheckAsync(CancellationToken cancellationToken)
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

    /// <summary>Makes the next request for the news check Steam, and forgets the cached articles.</summary>
    public void Invalidate()
    {
        lock (_lock)
        {
            _check = null;
        }

        _articles.Clear();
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
                _articles.Remove(slug);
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
