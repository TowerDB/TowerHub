using Tower.Server.Enums;

namespace Tower.Server.Models.Responses;

/// <summary>One hit of an attack. Hits that share a <paramref name="Sequence"/> land together.</summary>
public record AttackValue(
    short Sequence,
    short Hit,
    DamageKind Kind,
    decimal Value,
    decimal? MaxValue = null,
    decimal? DurationSeconds = null,
    decimal? IntervalSeconds = null);
