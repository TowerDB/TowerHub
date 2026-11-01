namespace Tower.Server.Utilities.Cache;

/// <summary>
/// Holds the sitemap's XML for an hour, as building it reads every guide, build and news slug. Nothing drops it when content
/// changes, so a new page can take up to an hour to appear. Requests that arrive while it's built wait for that build.
/// </summary>
public class SitemapCache(TimeProvider time)
{
    private static readonly TimeSpan Lifetime = TimeSpan.FromHours(1);

    private readonly SemaphoreSlim _lock = new(1, 1);
    private string? _xml;
    private DateTimeOffset _builtAt;

    public async Task<string> GetAsync(Func<CancellationToken, Task<string>> build, CancellationToken cancellationToken)
    {
        await _lock.WaitAsync(cancellationToken);
        try
        {
            DateTimeOffset now = time.GetUtcNow();
            if (_xml is null || now - _builtAt >= Lifetime)
            {
                _xml = await build(cancellationToken);
                _builtAt = now;
            }

            return _xml;
        }
        finally
        {
            _lock.Release();
        }
    }

    /// <summary>Makes the next request build the sitemap again.</summary>
    public void Invalidate()
    {
        _lock.Wait();
        try
        {
            _xml = null;
        }
        finally
        {
            _lock.Release();
        }
    }
}
