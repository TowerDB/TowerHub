using Tower.Server.Models.Responses;

namespace Tower.Server.Utilities.Cache;

/// <summary>
/// Holds the 10 most recently read guides, each for 8 hours at most (see <see cref="LruCache{TKey, TValue}"/>, under
/// <c>Cache:Guides</c>). It holds them with CanEdit false, as it depends on who is reading. Saving or deleting a guide
/// drops it, and banning a user along with their guides drops them all.
/// </summary>
public class GuideCache(TimeProvider time, IConfiguration configuration)
{
    private readonly LruCache<string, GuideDetails> _guides = new(time, configuration, "Guides", 10, 8, StringComparer.OrdinalIgnoreCase);

    public GuideDetails? Get(string slug)
    {
        return _guides.Get(slug);
    }

    public void Set(GuideDetails guide)
    {
        _guides.Set(guide.Slug, guide);
    }

    public void Remove(string slug)
    {
        _guides.Remove(slug);
    }

    public void Invalidate()
    {
        _guides.Clear();
    }
}
