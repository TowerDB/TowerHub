namespace Tower.Server.Models.Entities;

/// <summary>Numbers that vary by level, such as cooldown or ammo, are <see cref="Stats"/>.</summary>
public class AbilityLevel
{
    public int Id { get; set; }
    public int AbilityVersionId { get; set; }
    public short Level { get; set; }
    /// <summary>Display text such as "15 / 15 / 10+10" until damage can be normalized.</summary>
    public string? DamageText { get; set; }
    /// <summary>What reaching this level adds.</summary>
    public string? UpgradeEffect { get; set; }

    public AbilityVersion AbilityVersion { get; set; } = null!;
    public List<AbilityStat> Stats { get; set; } = [];
}
