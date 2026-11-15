using System.Globalization;
using Tower.Server.Enums;
using Tower.Server.Models.Builds;
using Tower.Server.Models.Responses;

namespace Tower.Server.Utilities.Cache;

/// <summary>
/// Recently read guides, builds and news articles, and the first page of the Trending and Top lists. Each replica holds its
/// own and passes drops to the others (<see cref="CacheSignals"/>). Pages expire per 30-minute slot and rank as of its
/// start, so replicas agree. Guides and articles are held with CanEdit false, as it depends on the reader.
/// </summary>
public class ContentCache
{
    private readonly LruCache<string, GuideDetails> _guides;
    private readonly PageCache<GuidePageKey, PagedResults<GuideSummary>> _guidePages;
    private readonly LruCache<int, BuildRow> _builds;
    private readonly PageCache<BuildPageKey, PagedResults<BuildRow>> _buildPages;
    private readonly LruCache<string, NewsArticleDetails> _articles;
    private readonly CacheSignals _signals;

    public ICacheStore<string, GuideDetails> Guides
    {
        get { return _guides; }
    }

    /// <summary>First pages of the Trending and Top guide lists. Filters with a search are never cached.</summary>
    public IPageStore<GuidePageKey, PagedResults<GuideSummary>> GuidePages
    {
        get { return _guidePages; }
    }

    public ICacheStore<int, BuildRow> Builds
    {
        get { return _builds; }
    }

    /// <summary>First pages of the Trending and Top build lists. Filters with a search are never cached.</summary>
    public IPageStore<BuildPageKey, PagedResults<BuildRow>> BuildPages
    {
        get { return _buildPages; }
    }

    public ICacheStore<string, NewsArticleDetails> Articles
    {
        get { return _articles; }
    }

    public ContentCache(TimeProvider time, IConfiguration configuration, CacheSignals signals)
    {
        _guides = new(time, configuration, "Guides", 100, 1, StringComparer.OrdinalIgnoreCase);
        _guidePages = new(time, configuration, "GuidePages", 40);
        _builds = new(time, configuration, "Builds", 300, 1);
        _buildPages = new(time, configuration, "BuildPages", 60);
        _articles = new(time, configuration, "News", 30, 4, StringComparer.OrdinalIgnoreCase);
        _signals = signals;
        signals.Subscribe(Drop);
    }

    /// <summary>Drops the guide, and the cached pages as they may list it.</summary>
    public void RemoveGuide(string slug)
    {
        Remove(CacheSignalKind.Guide, slug);
    }

    /// <summary>Drops the build, and the cached pages as they may list it.</summary>
    public void RemoveBuild(int id)
    {
        Remove(CacheSignalKind.Build, id.ToString(CultureInfo.InvariantCulture));
    }

    public void RemoveArticle(string slug)
    {
        Remove(CacheSignalKind.NewsArticle, slug);
    }

    /// <summary>Drops the author's guides and builds, and the cached pages as they may list them.</summary>
    public void RemoveAuthor(int authorId)
    {
        Remove(CacheSignalKind.Author, authorId.ToString(CultureInfo.InvariantCulture));
    }

    /// <summary>Forgets everything, on every replica.</summary>
    public void Invalidate()
    {
        Remove(CacheSignalKind.Content, null);
    }

    private void Remove(CacheSignalKind kind, string? key)
    {
        Drop(new CacheSignal(kind, key));
        _signals.Publish(kind, key);
    }

    // Also what a signal from another replica runs, so it never signals back.
    private void Drop(CacheSignal signal)
    {
        if (signal.Kind == CacheSignalKind.Guide && signal.Key is not null)
        {
            _guides.Remove(signal.Key);
            _guidePages.Clear();
        }
        else if (signal.Kind == CacheSignalKind.Build && int.TryParse(signal.Key, NumberStyles.None, CultureInfo.InvariantCulture, out int id))
        {
            _builds.Remove(id);
            _buildPages.Clear();
        }
        else if (signal.Kind == CacheSignalKind.NewsArticle && signal.Key is not null)
        {
            _articles.Remove(signal.Key);
        }
        else if (signal.Kind == CacheSignalKind.Author && int.TryParse(signal.Key, NumberStyles.None, CultureInfo.InvariantCulture, out int authorId))
        {
            _guides.RemoveWhere(guide => guide.AuthorId == authorId);
            _guidePages.Clear();
            _builds.RemoveWhere(build => build.AuthorId == authorId);
            _buildPages.Clear();
        }
        else if (signal.Kind is CacheSignalKind.Content or CacheSignalKind.Everything)
        {
            _guides.Clear();
            _guidePages.Clear();
            _builds.Clear();
            _buildPages.Clear();
            _articles.Clear();
        }
    }
}
