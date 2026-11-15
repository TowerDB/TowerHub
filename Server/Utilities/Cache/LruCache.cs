namespace Tower.Server.Utilities.Cache;

/// <summary>
/// Holds the most recently read values, least recently used out first, each for a set time at most. The capacity and the
/// lifetime in hours come from <c>Cache:{name}:Capacity</c> and <c>Cache:{name}:LifetimeHours</c>, falling back to the
/// defaults given. A capacity below 1 counts as 1, and a negative lifetime as 0.
/// </summary>
public class LruCache<TKey, TValue>(TimeProvider time, IConfiguration configuration, string name, int defaultCapacity, double defaultLifetimeHours, IEqualityComparer<TKey>? comparer = null)
    : ICacheStore<TKey, TValue>
    where TKey : notnull
{
    private readonly int _capacity = Math.Max(1, configuration.GetValue($"Cache:{name}:Capacity", defaultCapacity));
    private readonly TimeSpan _lifetime = TimeSpan.FromHours(Math.Max(0, configuration.GetValue($"Cache:{name}:LifetimeHours", defaultLifetimeHours)));

    private readonly Lock _lock = new();
    private readonly Dictionary<TKey, LinkedListNode<Entry>> _entries = new(comparer);
    private readonly LinkedList<Entry> _recent = new();

    private record Entry(TKey Key, TValue Value, DateTimeOffset CachedAt);

    /// <summary>Returns a cached value and marks it the most recently used, or null when it isn't cached or has outlived its lifetime.</summary>
    public TValue? Get(TKey key)
    {
        lock (_lock)
        {
            if (!_entries.TryGetValue(key, out LinkedListNode<Entry>? node))
            {
                return default;
            }

            _recent.Remove(node);
            if (time.GetUtcNow() - node.Value.CachedAt >= _lifetime)
            {
                _entries.Remove(node.Value.Key);
                return default;
            }

            _recent.AddFirst(node);
            return node.Value.Value;
        }
    }

    /// <summary>Caches a value as the most recently used, dropping the least recently used once the cache is full.</summary>
    public void Set(TKey key, TValue value)
    {
        lock (_lock)
        {
            if (_entries.Remove(key, out LinkedListNode<Entry>? existing))
            {
                _recent.Remove(existing);
            }

            _entries[key] = _recent.AddFirst(new Entry(key, value, time.GetUtcNow()));
            if (_recent.Count > _capacity)
            {
                _entries.Remove(_recent.Last!.Value.Key);
                _recent.RemoveLast();
            }
        }
    }

    public void Remove(TKey key)
    {
        lock (_lock)
        {
            if (_entries.Remove(key, out LinkedListNode<Entry>? node))
            {
                _recent.Remove(node);
            }
        }
    }

    /// <summary>Drops every value the test picks out.</summary>
    public void RemoveWhere(Func<TValue, bool> isMatch)
    {
        lock (_lock)
        {
            foreach (LinkedListNode<Entry> node in _entries.Values.Where(node => isMatch(node.Value.Value)).ToList())
            {
                _entries.Remove(node.Value.Key);
                _recent.Remove(node);
            }
        }
    }

    public void Clear()
    {
        lock (_lock)
        {
            _entries.Clear();
            _recent.Clear();
        }
    }
}
