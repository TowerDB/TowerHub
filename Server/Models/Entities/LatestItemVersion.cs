namespace Tower.Server.Models.Entities;

/// <summary>A row of the LatestItemVersions view, which points each item at its current version. Read-only.</summary>
public class LatestItemVersion
{
    public int ItemId { get; set; }
    public int ItemVersionId { get; set; }

    public Item Item { get; set; } = null!;
    public ItemVersion Version { get; set; } = null!;
}
