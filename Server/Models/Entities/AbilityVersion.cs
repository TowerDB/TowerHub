namespace Tower.Server.Models.Entities;

/// <summary>A full snapshot of an ability as of a patch, including its levels and mechanics.</summary>
public class AbilityVersion
{
    public int Id { get; set; }
    public int AbilityId { get; set; }
    public int PatchId { get; set; }
    public required string Name { get; set; }
    public required string Description { get; set; }
    public required string IconPath { get; set; }

    public Ability Ability { get; set; } = null!;
    public Patch Patch { get; set; } = null!;
    public List<AbilityLevel> Levels { get; set; } = [];
    public List<AbilityMechanic> Mechanics { get; set; } = [];
}
