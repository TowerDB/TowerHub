using Tower.Server.Models.Builds;

namespace Tower.Server.Utilities.Cache;

/// <summary>
/// Holds the 20 most recently read builds, each for 8 hours at most (see <see cref="LruCache{TKey, TValue}"/>, under
/// <c>Cache:Builds</c>). It holds the rows as saved, not the details, which depend on the game data and on who is
/// reading. Saving or deleting a build drops it, and banning a user along with their builds drops them all.
/// </summary>
public class BuildCache(TimeProvider time, IConfiguration configuration)
{
    private readonly LruCache<int, BuildRow> _builds = new(time, configuration, "Builds", 20, 8);

    public BuildRow? Get(int id)
    {
        return _builds.Get(id);
    }

    public void Set(BuildRow build)
    {
        _builds.Set(build.Id, build);
    }

    public void Remove(int id)
    {
        _builds.Remove(id);
    }

    public void Invalidate()
    {
        _builds.Clear();
    }
}
