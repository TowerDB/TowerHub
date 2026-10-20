namespace Tower.Server.Models.Entities;

public class ItemVersion
{
    public int Id { get; set; }
    public int ItemId { get; set; }
    public int PatchId { get; set; }
    public required string Name { get; set; }
    public string? Description { get; set; }
    public string? Lore { get; set; }
    public required string IconPath { get; set; }
    /// <summary>Only consumables stack; everything else is 1.</summary>
    public short MaxStackCount { get; set; } = 1;
    /// <summary>In game. An eternal's item is only available while its eternal is active too.</summary>
    public bool IsActive { get; set; }

    public Item Item { get; set; } = null!;
    public Patch Patch { get; set; } = null!;
}
