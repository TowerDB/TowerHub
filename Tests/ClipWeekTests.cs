using Tower.Server.Utilities;

namespace Tower.Server.Tests;

public class ClipWeekTests
{
    [TestCase("2026-11-16T00:00:00Z", "2026-11-16")]
    [TestCase("2026-11-18T12:00:00Z", "2026-11-16")]
    [TestCase("2026-11-22T23:59:59Z", "2026-11-16")]
    [TestCase("2026-11-23T00:00:00Z", "2026-11-23")]
    // Late Sunday in New York is already Monday in UTC.
    [TestCase("2026-11-22T20:00:00-05:00", "2026-11-23")]
    public void Current_IsTheMondayThatStartsTheWeekInUtc(string time, string monday)
    {
        Assert.That(ClipWeek.Current(DateTimeOffset.Parse(time)), Is.EqualTo(DateOnly.Parse(monday)));
    }

    [Test]
    public void EndOf_IsMidnightUtcAtTheEndOfSunday()
    {
        Assert.That(ClipWeek.EndOf(new DateOnly(2026, 11, 16)), Is.EqualTo(new DateTimeOffset(2026, 11, 23, 0, 0, 0, TimeSpan.Zero)));
    }
}
