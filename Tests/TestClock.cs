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

    /// <summary>Moves to the start of the next slot, as cached list pages expire on slot boundaries (counted from midnight UTC).</summary>
    public void AlignTo(TimeSpan slot)
    {
        Advance(TimeSpan.FromTicks(slot.Ticks - GetUtcNow().UtcTicks % slot.Ticks));
    }

    /// <summary>When the slot the clock is in began.</summary>
    public DateTimeOffset SlotStart(TimeSpan slot)
    {
        DateTimeOffset now = GetUtcNow();
        return new DateTimeOffset(now.UtcTicks - now.UtcTicks % slot.Ticks, TimeSpan.Zero);
    }
}
