using Tower.Server.Enums;

namespace Tower.Server.Models.Responses;

/// <summary>An item in the game as of the latest patch.</summary>
/// <param name="EternalSlug">Null for generic items and anchors.</param>
/// <param name="Abilities">The primary ability first, then a weapon's secondary. Anchors have none.</param>
public record ItemDetails(
    string Slug,
    string Name,
    ItemSlot Slot,
    string? EternalSlug,
    string? Description,
    string? Lore,
    short MaxStackCount,
    List<AbilityDetails> Abilities);
