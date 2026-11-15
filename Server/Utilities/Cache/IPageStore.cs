namespace Tower.Server.Utilities.Cache;

/// <summary>The part of a <see cref="PageCache{TKey, TPage}"/> that callers get. Dropping goes through <see cref="ContentCache"/>.</summary>
public interface IPageStore<TKey, TPage>
    where TKey : notnull
{
    /// <summary>The start of the current slot, to rank a page as of and to get and set it by. Ask once per request.</summary>
    DateTimeOffset Slot();

    /// <summary>The cached page, or null when there is none for the slot.</summary>
    TPage? Get(DateTimeOffset slot, TKey key);

    void Set(DateTimeOffset slot, TKey key, TPage page);
}
