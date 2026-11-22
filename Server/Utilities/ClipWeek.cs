namespace Tower.Server.Utilities;

/// <summary>
/// Clip of the Week's weeks run from Monday to the end of Sunday in UTC, so they turn over at the same moment for everyone.
/// A week is named by the date of its Monday.
/// </summary>
public static class ClipWeek
{
    /// <summary>The week the moment falls in.</summary>
    public static DateOnly Current(DateTimeOffset time)
    {
        DateOnly day = DateOnly.FromDateTime(time.UtcDateTime);
        int daysSinceMonday = ((int)day.DayOfWeek + 6) % 7;
        return day.AddDays(-daysSinceMonday);
    }

    /// <summary>Midnight UTC at the end of the week's Sunday, when the next week starts.</summary>
    public static DateTimeOffset EndOf(DateOnly week)
    {
        return new DateTimeOffset(week.AddDays(7).ToDateTime(TimeOnly.MinValue), TimeSpan.Zero);
    }

    /// <summary>The week before.</summary>
    public static DateOnly Before(DateOnly week)
    {
        return week.AddDays(-7);
    }
}
