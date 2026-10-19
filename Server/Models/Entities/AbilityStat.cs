namespace Tower.Server.Models.Entities;

public class AbilityStat
{
    public int AbilityLevelId { get; set; }
    public int StatId { get; set; }
    public decimal Value { get; set; }

    public AbilityLevel AbilityLevel { get; set; } = null!;
    public Stat Stat { get; set; } = null!;
}
