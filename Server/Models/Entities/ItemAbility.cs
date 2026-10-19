namespace Tower.Server.Models.Entities;

/// <summary>Links an item to one of its abilities. Only weapons have a secondary.</summary>
public class ItemAbility
{
    public int ItemId { get; set; }
    public int AbilityId { get; set; }
    public bool IsSecondary { get; set; }

    public Item Item { get; set; } = null!;
    public Ability Ability { get; set; } = null!;
}
