using System.Globalization;
using Tower.Server.Enums;

namespace Tower.Server.Utilities.Changelogs;

/// <summary>
/// One value a version holds, such as the cooldown at level 2. Versions are compared fact by fact, matched by property,
/// name and level.
/// </summary>
/// <param name="Name">The stat or mechanic, for those properties.</param>
/// <param name="Level">The ability level, for values that vary by level.</param>
/// <param name="Value">As the client shows it. Null or empty means the version doesn't have it.</param>
/// <param name="Unit">The stat's unit, which isn't compared.</param>
public record Fact(ChangeProperty Property, string? Name, short? Level, string? Value, Unit? Unit = null)
{
    public static string Format(bool value)
    {
        return value ? "true" : "false";
    }

    public static string Format(short value)
    {
        return value.ToString(CultureInfo.InvariantCulture);
    }

    /// <summary>Without trailing zeros, as Postgres returns numeric(8, 2) as 1.50.</summary>
    public static string Format(decimal value)
    {
        return value.ToString("0.##", CultureInfo.InvariantCulture);
    }
}
