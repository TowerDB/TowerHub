namespace Tower.Server.Utilities.Cache;

/// <summary>The part of a cache that callers get. Dropping goes through <see cref="ContentCache"/>, which tells the other replicas.</summary>
public interface ICacheStore<TKey, TValue>
    where TKey : notnull
{
    /// <summary>The cached value, or null when there is none.</summary>
    TValue? Get(TKey key);

    void Set(TKey key, TValue value);
}
