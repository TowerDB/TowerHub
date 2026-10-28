using Tower.Server.Enums;

namespace Tower.Server.Models.Items;

/// <summary>What narrows a list of items. Each can be null or empty.</summary>
/// <param name="Search">Keeps items whose name contains it, ignoring case.</param>
/// <param name="Slot">Keeps items for the slot.</param>
/// <param name="EternalSlug">Keeps items that belong to the eternal.</param>
/// <param name="Mechanics">Keeps items that have every one of them, ignoring case.</param>
public record ItemFilters(string? Search, ItemSlot? Slot, string? EternalSlug, List<string> Mechanics);
