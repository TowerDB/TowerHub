using Tower.Server.Enums;
using Tower.Server.Models.Builds;

namespace Tower.Server.Utilities.Cache;

/// <summary>What a cached first page of builds depends on, besides its slot.</summary>
public record BuildPageKey(string Tags, string? EternalSlug, string? ItemSlug, string? Author, Sort Sort, int PageSize)
{
    public static BuildPageKey From(BuildFilters filters, Sort sort, int pageSize)
    {
        // The tags are a set, so their order and repeats don't matter.
        string tags = string.Join(',', filters.Tags.Distinct().Order());
        return new BuildPageKey(tags, filters.EternalSlug, filters.ItemSlug, filters.Author?.ToLowerInvariant(), sort, pageSize);
    }
}
