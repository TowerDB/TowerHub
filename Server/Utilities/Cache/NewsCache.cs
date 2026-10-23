using Tower.Server.Models.Responses;

namespace Tower.Server.Utilities.Cache;

/// <summary>
/// Keeps the news in step with Arkheron's announcements on Steam, without a background job. A request for the news checks
/// Steam once 30 minutes have passed since the last check, and imports anything new before it reads. Requests that arrive
/// during a check wait for it rather than start another. It also holds the 10 most recently read articles, least recently
/// used out first, and each for 24 hours at most. An import that changes a cached article drops it.
/// </summary>
public class NewsCache(IServiceScopeFactory scopes, TimeProvider time, ILogger<NewsCache> logger)
{
    private static readonly TimeSpan CheckAfter = TimeSpan.FromMinutes(30);
    private static readonly TimeSpan ArticleLifetime = TimeSpan.FromHours(24);

    private const int ArticleCapacity = 10;

    private readonly Lock _lock = new();
    private readonly Lock _articlesLock = new();
    private readonly Dictionary<string, LinkedListNode<CachedArticle>> _articles = new();
    // Most recently used first.
    private readonly LinkedList<CachedArticle> _recent = new();
    private Task? _check;
    private DateTimeOffset _checkedAt;

    private record CachedArticle(string Key, NewsArticleDetails Article, DateTimeOffset CachedAt);

    /// <summary>Returns a cached article and marks it the most recently used, or null when it isn't cached or was cached over 24 hours ago.</summary>
    public NewsArticleDetails? GetArticle(string slug)
    {
        lock (_articlesLock)
        {
            if (!_articles.TryGetValue(slug.ToLowerInvariant(), out LinkedListNode<CachedArticle>? node))
            {
                return null;
            }

            _recent.Remove(node);
            if (time.GetUtcNow() - node.Value.CachedAt >= ArticleLifetime)
            {
                _articles.Remove(node.Value.Key);
                return null;
            }

            _recent.AddFirst(node);
            return node.Value.Article;
        }
    }

    /// <summary>Caches an article as the most recently used, dropping the least recently used once 10 are held.</summary>
    public void SetArticle(NewsArticleDetails article)
    {
        string key = article.Slug.ToLowerInvariant();
        lock (_articlesLock)
        {
            if (_articles.Remove(key, out LinkedListNode<CachedArticle>? existing))
            {
                _recent.Remove(existing);
            }

            _articles[key] = _recent.AddFirst(new CachedArticle(key, article, time.GetUtcNow()));
            if (_recent.Count > ArticleCapacity)
            {
                _articles.Remove(_recent.Last!.Value.Key);
                _recent.RemoveLast();
            }
        }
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

        ClearArticles();
    }

    private void RemoveArticle(string slug)
    {
        lock (_articlesLock)
        {
            if (_articles.Remove(slug.ToLowerInvariant(), out LinkedListNode<CachedArticle>? node))
            {
                _recent.Remove(node);
            }
        }
    }

    private void ClearArticles()
    {
        lock (_articlesLock)
        {
            _articles.Clear();
            _recent.Clear();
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
                RemoveArticle(slug);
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
