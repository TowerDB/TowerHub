namespace Tower.Server.Models.Arkheron;

/// <summary>An item from the Arkheron API. Each level of an upgradable item is its own entry, suffixed _lvl1 to _lvl3.</summary>
/// <param name="CategoryName">Weapon, Amulet, Crown or Consumable.</param>
public record ArkheronItem(
    string Identifier,
    string DisplayName,
    string CategoryName,
    string Icon,
    short MaxStackCount,
    List<ArkheronAbility> Abilities,
    string? DisplayDescription = null,
    string? ItemLore = null);
