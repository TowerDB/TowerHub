namespace Tower.Server.Models.Responses;

/// <summary>A build's items, each as it was in the patch the build is locked to.</summary>
public record BuildLoadout(
    ItemDetails Crown,
    ItemDetails Amulet,
    ItemDetails FirstWeapon,
    ItemDetails SecondWeapon,
    ItemDetails Anchor,
    ItemDetails Consumable);
