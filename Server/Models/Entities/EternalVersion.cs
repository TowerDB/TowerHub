namespace Tower.Server.Models.Entities;

public class EternalVersion
{
    public int Id { get; set; }
    public int EternalId { get; set; }
    public int PatchId { get; set; }
    public required string Name { get; set; }
    public required string Title { get; set; }
    public required string Description { get; set; }
    public required string IconPath { get; set; }
    public required string SetBonusName { get; set; }
    public required string SetBonusDescription { get; set; }
    /// <summary>In rotation.</summary>
    public bool IsActive { get; set; }

    public Eternal Eternal { get; set; } = null!;
    public Patch Patch { get; set; } = null!;
}
