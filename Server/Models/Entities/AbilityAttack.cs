using Tower.Server.Enums;

namespace Tower.Server.Models.Entities;

/// <summary>
/// One hit at an ability level. Attacks land in <see cref="Sequence"/> order, and hits that share a sequence land together,
/// so "15 / 15 / 10+10" is sequences 1, 2 and 3, the last with two hits.
/// </summary>
public class AbilityAttack
{
    public int AbilityLevelId { get; set; }
    public short Sequence { get; set; }
    public short Hit { get; set; }
    public DamageKind Kind { get; set; }
    public decimal Value { get; set; }
    /// <summary>A charge or ramp: <see cref="Value"/> up to this.</summary>
    public decimal? MaxValue { get; set; }
    /// <summary>For <see cref="DamageKind.OverTime"/>.</summary>
    public decimal? DurationSeconds { get; set; }
    /// <summary>For <see cref="DamageKind.Periodic"/>.</summary>
    public decimal? IntervalSeconds { get; set; }

    public AbilityLevel AbilityLevel { get; set; } = null!;
}
