namespace Tower.Server.Enums;

/// <summary>Maps to the "DamageKind" Postgres enum. Member names must match its values exactly.</summary>
public enum DamageKind
{
    /// <summary>Lands on hit.</summary>
    Direct,
    /// <summary>Splashes around the target.</summary>
    Area,
    /// <summary>The value spread over a number of seconds once applied.</summary>
    OverTime,
    /// <summary>The value every few seconds while its condition holds, such as standing in an aura. It has no total.</summary>
    Periodic,
}
