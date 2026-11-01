using Tower.Server.Enums;
using Tower.Server.Models.Guides;
using Tower.Server.Models.Responses;

namespace Tower.Server.Utilities.Cache;

/// <summary>
/// Holds the 10 most recently read guides, each for 1 hour at most (see <see cref="LruCache{TKey, TValue}"/>, under
/// <c>Cache:Guides</c>). It holds them with CanEdit false, as it depends on who is reading. Saving or deleting a guide
/// drops it, and banning a user along with their guides drops them all.
/// It also holds the first page of the Trending and Top lists, whose ratings and comments are costly to sort by, for 30
/// minutes (<c>Cache:GuidePages</c>). Any save, delete or ban drops those pages too, but a new guide, rating or comment
/// only shows once they expire.
/// </summary>
public class GuideCache(TimeProvider time, IConfiguration configuration)
{
    private record PageKey(GuideCategory? Category, string? Author, Sort Sort, int PageSize);

    private readonly LruCache<string, GuideDetails> _guides = new(time, configuration, "Guides", 10, 1, StringComparer.OrdinalIgnoreCase);
    private readonly LruCache<PageKey, PagedResults<GuideSummary>> _pages = new(time, configuration, "GuidePages", 30, 0.5);

    public GuideDetails? Get(string slug)
    {
        return _guides.Get(slug);
    }

    public void Set(GuideDetails guide)
    {
        _guides.Set(guide.Slug, guide);
    }

    /// <summary>Drops the guide, and the cached pages as they may list it.</summary>
    public void Remove(string slug)
    {
        _guides.Remove(slug);
        _pages.Clear();
    }

    /// <summary>A cached first page, or null. Filters with a search are never cached.</summary>
    public PagedResults<GuideSummary>? GetPage(GuideFilters filters, Sort sort, int pageSize)
    {
        return _pages.Get(KeyOf(filters, sort, pageSize));
    }

    public void SetPage(GuideFilters filters, Sort sort, int pageSize, PagedResults<GuideSummary> results)
    {
        _pages.Set(KeyOf(filters, sort, pageSize), results);
    }

    public void Invalidate()
    {
        _guides.Clear();
        _pages.Clear();
    }

    private static PageKey KeyOf(GuideFilters filters, Sort sort, int pageSize)
    {
        return new PageKey(filters.Category, filters.Author?.ToLowerInvariant(), sort, pageSize);
    }
}
