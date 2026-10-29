using Tower.Server.Models.Responses;

namespace Tower.Server.Utilities.Cache;

/// <summary>
/// Holds the 10 most recently read guides, each for 8 hours at most (see <see cref="LruCache{TKey, TValue}"/>, under
/// <c>Cache:Guides</c>). It holds them with CanEdit false, as it depends on who is reading. Saving or deleting a guide
/// drops it, and banning a user along with their guides drops them all.
/// </summary>
public class GuideCache(TimeProvider time, IConfiguration configuration)
{
    private readonly LruCache<int, GuideDetails> _guides = new(time, configuration, "Guides", 10, 8);

    public GuideDetails? Get(int id)
    {
        return _guides.Get(id);
    }

    public void Set(GuideDetails guide)
    {
        _guides.Set(guide.Id, guide);
    }

    public void Remove(int id)
    {
        _guides.Remove(id);
    }

    public void Invalidate()
    {
        _guides.Clear();
    }
}
