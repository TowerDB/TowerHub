using System.Globalization;
using Tower.Server.Enums;
using Tower.Server.Models.Responses;

namespace Tower.Server.Utilities;

/// <summary>
/// Writes an ability level's attacks as text. Attacks are separated by " / " and the hits of one attack by "+", with three
/// or more identical hits written as "3×9". A range is "20-45", a periodic hit "12 per 0.5s", and splash and damage over
/// time follow the direct hits: "25 + 10 AoE", "25 + 15 over 3s".
/// </summary>
public static class DamageFormatter
{
    /// <summary>The attacks as text, or null if there are none.</summary>
    public static string? Format(IEnumerable<AttackValue> attacks)
    {
        List<string> sequences = attacks
            .GroupBy(attack => attack.Sequence)
            .OrderBy(sequence => sequence.Key)
            .Select(sequence => FormatSequence(sequence.OrderBy(attack => attack.Hit).ToList()))
            .ToList();
        return sequences.Count == 0 ? null : string.Join(" / ", sequences);
    }

    private static string FormatSequence(List<AttackValue> hits)
    {
        List<AttackValue> main = hits.Where(hit => hit.Kind is DamageKind.Direct or DamageKind.Periodic).ToList();
        string text = FormatMain(main);

        foreach (AttackValue hit in hits.Where(hit => hit.Kind is DamageKind.Area or DamageKind.OverTime))
        {
            string extra = hit.Kind == DamageKind.Area
                ? $"{Number(hit)} AoE"
                : $"{Number(hit)} over {Number(hit.DurationSeconds)}s";
            text = text.Length == 0 ? extra : $"{text} + {extra}";
        }

        return text;
    }

    // Hits that tick at one interval share a single "per 0.5s" at the end.
    private static string FormatMain(List<AttackValue> main)
    {
        bool sharedInterval = main.Count > 0 && main.All(hit => hit.Kind == DamageKind.Periodic) && main.Select(hit => hit.IntervalSeconds).Distinct().Count() == 1;
        List<string> numbers = main.Select(hit => sharedInterval || hit.Kind != DamageKind.Periodic ? Number(hit) : $"{Number(hit)} per {Number(hit.IntervalSeconds)}s").ToList();

        string text = numbers.Count >= 3 && numbers.Distinct().Count() == 1
            ? $"{numbers.Count}×{numbers[0]}"
            : string.Join("+", numbers);
        return sharedInterval ? $"{text} per {Number(main[0].IntervalSeconds)}s" : text;
    }

    private static string Number(AttackValue hit)
    {
        return hit.MaxValue is decimal max ? $"{Number(hit.Value)}-{Number(max)}" : Number(hit.Value);
    }

    private static string Number(decimal? value)
    {
        return (value ?? 0m).ToString("0.##", CultureInfo.InvariantCulture);
    }
}
