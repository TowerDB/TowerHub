using System.Linq.Expressions;
using Tower.Server.Enums;
using Tower.Server.Models.Entities;
using Tower.Server.Utilities;

namespace Tower.Server.Accessors;

public abstract class RankedSortingAccessor<T>(TimeProvider time) : SortingAccessor<T>(time) where T : class, ISortable
{
    protected abstract Expression<Func<T, int>> RatingCount { get; }

    /// <summary>Zero when unrated. Without the coalesce, Postgres would put the unrated first, as it sorts nulls first when descending.</summary>
    protected abstract Expression<Func<T, double>> AverageRating { get; }

    /// <summary>Top is the best average first, with anything under the minimum number of ratings after the rest.</summary>
    protected override IOrderedQueryable<T> Sorted(IQueryable<T> items, Sort sort, DateTimeOffset asOf)
    {
        if (sort == Sort.Top)
        {
            return Newest(items
                .OrderByDescending(AtLeast(RatingCount, Ranking.TopMinimumRatings))
                .ThenByDescending(AverageRating)
                .ThenByDescending(RatingCount));
        }

        return base.Sorted(items, sort, asOf);
    }

    private static Expression<Func<T, bool>> AtLeast(Expression<Func<T, int>> value, int minimum)
    {
        return Expression.Lambda<Func<T, bool>>(
            Expression.GreaterThanOrEqual(value.Body, Expression.Constant(minimum)),
            value.Parameters);
    }
}
