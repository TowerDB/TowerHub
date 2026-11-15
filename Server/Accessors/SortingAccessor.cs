using System.Linq.Expressions;
using Tower.Server.Enums;
using Tower.Server.Models.Entities;
using Tower.Server.Utilities;

namespace Tower.Server.Accessors;

public abstract class SortingAccessor<T>(TimeProvider time) where T : class, ISortable
{
    protected TimeProvider Time { get; } = time;

    /// <summary>What trending ranks by: the comments, ratings and the like made since the given time.</summary>
    protected abstract Expression<Func<T, int>> RecentActivity(DateTimeOffset since);

    /// <summary>
    /// Trending is the most recent activity first, counted back from asOf. Latest, and any value Sort doesn't name, is newest
    /// first.
    /// </summary>
    protected virtual IOrderedQueryable<T> Sorted(IQueryable<T> items, Sort sort, DateTimeOffset asOf)
    {
        if (sort == Sort.Trending)
        {
            return Newest(items.OrderByDescending(RecentActivity(asOf - Ranking.TrendingWindow)));
        }

        return items
            .OrderByDescending(item => item.PublishedAt)
            .ThenByDescending(item => item.Id);
    }

    /// <summary>Breaks ties newest first, then by Id so the order is stable across pages.</summary>
    protected static IOrderedQueryable<T> Newest(IOrderedQueryable<T> items)
    {
        return items
            .ThenByDescending(item => item.PublishedAt)
            .ThenByDescending(item => item.Id);
    }
}
