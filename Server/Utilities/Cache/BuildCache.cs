using Tower.Server.Enums;
using Tower.Server.Models.Builds;
using Tower.Server.Models.Responses;

namespace Tower.Server.Utilities.Cache;

/// <summary>
/// Holds the 20 most recently read builds, each for 1 hour at most (see <see cref="LruCache{TKey, TValue}"/>, under
/// <c>Cache:Builds</c>). It holds the rows as saved, not the details, which depend on the game data and on who is
/// reading. Saving or deleting a build drops it, and banning a user along with their builds drops them all.
/// It also holds the rows of the first page of the Trending and Top lists, whose ratings and comments are costly to sort
/// by, for 30 minutes (<c>Cache:BuildPages</c>). Any save, delete or ban drops those pages too, but a new build, rating or
/// comment only shows once they expire.
/// </summary>
public class BuildCache(TimeProvider time, IConfiguration configuration)
{
    private record PageKey(string Tags, string? EternalSlug, string? ItemSlug, string? Author, Sort Sort, int PageSize);

    private readonly LruCache<int, BuildRow> _builds = new(time, configuration, "Builds", 20, 1);
    private readonly LruCache<PageKey, PagedResults<BuildRow>> _pages = new(time, configuration, "BuildPages", 30, 0.5);

    public BuildRow? Get(int id)
    {
        return _builds.Get(id);
    }

    public void Set(BuildRow build)
    {
        _builds.Set(build.Id, build);
    }

    /// <summary>Drops the build, and the cached pages as they may list it.</summary>
    public void Remove(int id)
    {
        _builds.Remove(id);
        _pages.Clear();
    }

    /// <summary>A cached first page, or null. Filters with a search are never cached.</summary>
    public PagedResults<BuildRow>? GetPage(BuildFilters filters, Sort sort, int pageSize)
    {
        return _pages.Get(KeyOf(filters, sort, pageSize));
    }

    public void SetPage(BuildFilters filters, Sort sort, int pageSize, PagedResults<BuildRow> results)
    {
        _pages.Set(KeyOf(filters, sort, pageSize), results);
    }

    public void Invalidate()
    {
        _builds.Clear();
        _pages.Clear();
    }

    private static PageKey KeyOf(BuildFilters filters, Sort sort, int pageSize)
    {
        // The tags are a set, so their order and repeats don't matter.
        string tags = string.Join(',', filters.Tags.Distinct().Order());
        return new PageKey(tags, filters.EternalSlug, filters.ItemSlug, filters.Author?.ToLowerInvariant(), sort, pageSize);
    }
}
