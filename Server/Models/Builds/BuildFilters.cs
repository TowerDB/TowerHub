using Tower.Server.Enums;

namespace Tower.Server.Models.Builds;

/// <summary>What narrows a list of builds. Each can be null or empty.</summary>
/// <param name="Search">Keeps builds whose name contains it, ignoring case.</param>
/// <param name="Tags">Keeps builds that have every one of them.</param>
/// <param name="EternalSlug">Keeps builds with an item that belongs to the eternal.</param>
/// <param name="ItemSlug">Keeps builds that use the item.</param>
/// <param name="Author">Keeps the builds of the user with this username, ignoring case.</param>
public record BuildFilters(string? Search, List<Tag> Tags, string? EternalSlug, string? ItemSlug, string? Author);
