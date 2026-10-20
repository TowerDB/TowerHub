using Tower.Server.Enums;

namespace Tower.Server.Models.Entities;

/// <summary>Stable identity of an item. Anything a patch can change lives in <see cref="ItemVersion"/>.</summary>
public class Item
{
    public int Id { get; set; }
    public required string Slug { get; set; }
    public required string GameIdentifier { get; set; }
    public ItemSlot Slot { get; set; }
    /// <summary>Null for generic items and anchors.</summary>
    public int? EternalId { get; set; }

    public Eternal? Eternal { get; set; }
    public List<ItemVersion> Versions { get; set; } = [];
    /// <summary>Null until the item has a version.</summary>
    public LatestItemVersion? Latest { get; set; }
    public List<ItemAbility> Abilities { get; set; } = [];
}
