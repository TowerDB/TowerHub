namespace Tower.Server.Models;

/// <summary>Maps to the "ItemSlot" Postgres enum. Member names must match its values exactly.</summary>
public enum ItemSlot
{
    Weapon,
    Amulet,
    Crown,
    Consumable,
    Anchor,
}
