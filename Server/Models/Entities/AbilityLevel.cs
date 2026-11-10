namespace Tower.Server.Models.Entities;

/// <summary>Damage is <see cref="Attacks"/>. Other numbers that vary by level, such as cooldown or ammo, are <see cref="Stats"/>.</summary>
public class AbilityLevel
{
    public int Id { get; set; }
    public int AbilityVersionId { get; set; }
    public short Level { get; set; }
    /// <summary>What reaching this level adds.</summary>
    public string? UpgradeEffect { get; set; }

    public AbilityVersion AbilityVersion { get; set; } = null!;
    public List<AbilityAttack> Attacks { get; set; } = [];
    public List<AbilityStat> Stats { get; set; } = [];
}
