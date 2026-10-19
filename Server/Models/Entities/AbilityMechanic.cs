namespace Tower.Server.Models.Entities;

public class AbilityMechanic
{
    public int AbilityVersionId { get; set; }
    public int MechanicId { get; set; }
    public short UnlockedAtLevel { get; set; } = 1;

    public AbilityVersion AbilityVersion { get; set; } = null!;
    public Mechanic Mechanic { get; set; } = null!;
}
