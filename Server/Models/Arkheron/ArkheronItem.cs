namespace Tower.Server.Models.Arkheron;

/// <summary>An item from the Arkheron API. Each level of an upgradable item is its own entry, suffixed _lvl1 to _lvl3.</summary>
/// <param name="UpgradeLevel">1 to 3, matching the identifier's _lvl suffix. 1 for an item with no levels.</param>
/// <param name="UpgradeInfo">What reaching this level adds. At level 3 it's the item's upgrade; level 1 has a placeholder and level 2 "Cooldown reduced".</param>
/// <param name="CategoryName">Weapon, Amulet, Crown or Consumable.</param>
public record ArkheronItem(
    string Identifier,
    short UpgradeLevel,
    string DisplayName,
    string CategoryName,
    string Icon,
    short MaxStackCount,
    List<ArkheronAbility> Abilities,
    string? DisplayDescription = null,
    string? ItemLore = null,
    string? UpgradeInfo = null);
