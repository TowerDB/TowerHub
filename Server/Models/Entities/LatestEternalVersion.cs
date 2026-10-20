namespace Tower.Server.Models.Entities;

/// <summary>A row of the LatestEternalVersions view, which points each eternal at its current version. Read-only.</summary>
public class LatestEternalVersion
{
    public int EternalId { get; set; }
    public int EternalVersionId { get; set; }

    public Eternal Eternal { get; set; } = null!;
    public EternalVersion Version { get; set; } = null!;
}
