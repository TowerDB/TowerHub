namespace Tower.Server.Models.Entities;

/// <summary>A row of the LatestAbilityVersions view, which points each ability at its current version. Read-only.</summary>
public class LatestAbilityVersion
{
    public int AbilityId { get; set; }
    public int AbilityVersionId { get; set; }

    public Ability Ability { get; set; } = null!;
    public AbilityVersion Version { get; set; } = null!;
}
