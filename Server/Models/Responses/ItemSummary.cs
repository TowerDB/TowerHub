using Tower.Server.Enums;

namespace Tower.Server.Models.Responses;

/// <summary>An item as it's listed, without its abilities.</summary>
/// <param name="EternalSlug">Null for an item that belongs to no eternal.</param>
/// <param name="EternalName">Null for an item that belongs to no eternal.</param>
/// <param name="Mechanics">The distinct mechanics across the item's abilities, ordered by name.</param>
public record ItemSummary(
    string Slug,
    string Name,
    ItemSlot Slot,
    string? EternalSlug,
    string? EternalName,
    List<AbilityMechanicSummary> Mechanics);
