namespace Tower.Server.Utilities.Cache;

/// <summary>
/// First pages of a list, each held for one slot, counted from midnight UTC so every replica's slots begin together. The
/// slot's length is <c>Cache:{name}:LifetimeHours</c>, and a page is ranked as of the slot's start.
/// </summary>
public sealed class PageCache<TKey, TPage> : IPageStore<TKey, TPage>
    where TKey : notnull
{
    private readonly LruCache<SlotKey, TPage> _pages;
    private readonly TimeProvider _time;
    private readonly TimeSpan _slot;

    private record SlotKey(DateTimeOffset Slot, TKey Key);

    public PageCache(TimeProvider time, IConfiguration configuration, string name, int defaultCapacity)
    {
        _time = time;
        _slot = TimeSpan.FromHours(Math.Max(0, configuration.GetValue($"Cache:{name}:LifetimeHours", 0.5)));
        _pages = new(time, configuration, name, defaultCapacity, 0.5);
    }

    // With no lifetime there are no slots, and a page is as of now.
    public DateTimeOffset Slot()
    {
        DateTimeOffset now = _time.GetUtcNow();
        return _slot <= TimeSpan.Zero ? now : new DateTimeOffset(now.UtcTicks - now.UtcTicks % _slot.Ticks, TimeSpan.Zero);
    }

    public TPage? Get(DateTimeOffset slot, TKey key)
    {
        return _pages.Get(new SlotKey(slot, key));
    }

    public void Set(DateTimeOffset slot, TKey key, TPage page)
    {
        _pages.Set(new SlotKey(slot, key), page);
    }

    public void Clear()
    {
        _pages.Clear();
    }
}
