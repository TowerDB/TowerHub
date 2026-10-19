namespace Tower.Server.Tests;

/// <summary>The real time, moved on by however much a test has advanced it.</summary>
public class TestClock : TimeProvider
{
    private TimeSpan _offset;

    public override DateTimeOffset GetUtcNow()
    {
        return TimeProvider.System.GetUtcNow() + _offset;
    }

    public void Advance(TimeSpan time)
    {
        _offset += time;
    }
}
