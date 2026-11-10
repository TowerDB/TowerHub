using Tower.Server.Enums;
using Tower.Server.Models.Responses;
using Tower.Server.Utilities;

namespace Tower.Server.Tests;

public class DamageFormatterTests
{
    [Test]
    public void Format_ReturnsNull_WhenThereAreNoAttacks()
    {
        Assert.That(DamageFormatter.Format([]), Is.Null);
    }

    [Test]
    public void Format_SeparatesAttacksAndJoinsTheHitsOfOne()
    {
        string? text = DamageFormatter.Format([Direct(1, 1, 15), Direct(2, 1, 15), Direct(3, 1, 10), Direct(3, 2, 10)]);

        Assert.That(text, Is.EqualTo("15 / 15 / 10+10"));
    }

    [Test]
    public void Format_WritesThreeIdenticalHitsAsAProduct()
    {
        Assert.That(DamageFormatter.Format([Direct(1, 1, 9), Direct(1, 2, 9), Direct(1, 3, 9)]), Is.EqualTo("3×9"));
    }

    [Test]
    public void Format_WritesARangeWithAHyphen()
    {
        Assert.That(DamageFormatter.Format([new AttackValue(1, 1, DamageKind.Direct, 40m, MaxValue: 60m)]), Is.EqualTo("40-60"));
    }

    [Test]
    public void Format_PutsSplashAndDamageOverTimeAfterTheDirectHits()
    {
        string? text = DamageFormatter.Format(
        [
            Direct(1, 1, 20),
            new AttackValue(2, 1, DamageKind.Direct, 25m),
            new AttackValue(2, 2, DamageKind.OverTime, 15m, DurationSeconds: 3m),
            new AttackValue(3, 1, DamageKind.Direct, 8m),
            new AttackValue(3, 2, DamageKind.Area, 15m),
        ]);

        Assert.That(text, Is.EqualTo("20 / 25 + 15 over 3s / 8 + 15 AoE"));
    }

    [Test]
    public void Format_WritesPeriodicHitsWithTheirInterval()
    {
        string? gloomies = DamageFormatter.Format([Periodic(1, 7m), Periodic(2, 7m)]);
        string? shock = DamageFormatter.Format([new AttackValue(1, 1, DamageKind.Periodic, 5m, MaxValue: 12m, IntervalSeconds: 0.25m)]);
        string? flamepath = DamageFormatter.Format([new AttackValue(1, 1, DamageKind.Periodic, 12m, IntervalSeconds: 0.5m), new AttackValue(1, 2, DamageKind.OverTime, 15m, DurationSeconds: 3m)]);

        using (Assert.EnterMultipleScope())
        {
            Assert.That(gloomies, Is.EqualTo("7 per 0.5s / 7 per 0.5s"));
            Assert.That(shock, Is.EqualTo("5-12 per 0.25s"));
            Assert.That(flamepath, Is.EqualTo("12 per 0.5s + 15 over 3s"));
        }
    }

    private static AttackValue Direct(short sequence, short hit, decimal value)
    {
        return new AttackValue(sequence, hit, DamageKind.Direct, value);
    }

    private static AttackValue Periodic(short sequence, decimal value)
    {
        return new AttackValue(sequence, 1, DamageKind.Periodic, value, IntervalSeconds: 0.5m);
    }
}
