namespace Tower.Server.Models;

/// <summary>Maps to the "Unit" Postgres enum. Member names must match its values exactly.</summary>
public enum Unit
{
    Seconds,
    Meters,
    Percent,
    Points,
    Count,
}
