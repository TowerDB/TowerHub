using Tower.Server.Enums;

namespace Tower.Server.Models.Responses;

/// <summary>One of an eternal's items, as shown on the eternal's page.</summary>
/// <param name="Abilities">The primary ability first, then a weapon's secondary.</param>
public record EternalItem(string Slug, string Name, ItemSlot Slot, string? Lore, List<AbilityDetails> Abilities);
