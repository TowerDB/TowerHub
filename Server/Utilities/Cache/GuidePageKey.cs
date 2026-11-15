using Tower.Server.Enums;
using Tower.Server.Models.Guides;

namespace Tower.Server.Utilities.Cache;

/// <summary>What a cached first page of guides depends on, besides its slot.</summary>
public record GuidePageKey(GuideCategory? Category, string? Author, Sort Sort, int PageSize)
{
    public static GuidePageKey From(GuideFilters filters, Sort sort, int pageSize)
    {
        return new GuidePageKey(filters.Category, filters.Author?.ToLowerInvariant(), sort, pageSize);
    }
}
