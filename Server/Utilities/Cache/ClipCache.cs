using Tower.Server.Models.Responses;

namespace Tower.Server.Utilities.Cache;

/// <summary>
/// Holds the standings of the clip round that closed last week, by the week the round was submitted in, so they
/// replace themselves when the week turns over (see <see cref="LruCache{TKey, TValue}"/>, under
/// <c>Cache:ClipStandings</c>). Their ratings are final, so only deleting a clip, or banning a user along with their clips
/// or ratings, changes them, and that drops them.
/// </summary>
public class ClipCache(TimeProvider time, IConfiguration configuration)
{
    private readonly LruCache<DateOnly, List<ClipStanding>> _standings = new(time, configuration, "ClipStandings", 2, 24 * 7);

    /// <summary>The cached standings of the round submitted in the week, or null.</summary>
    public List<ClipStanding>? GetPreviousStandings(DateOnly week)
    {
        return _standings.Get(week);
    }

    public void SetPreviousStandings(DateOnly week, List<ClipStanding> standings)
    {
        _standings.Set(week, standings);
    }

    public void Invalidate()
    {
        _standings.Clear();
    }
}
