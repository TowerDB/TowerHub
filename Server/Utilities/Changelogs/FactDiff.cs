using Tower.Server.Enums;
using Tower.Server.Models.Responses;

namespace Tower.Server.Utilities.Changelogs;

/// <summary>Compares two versions' facts. Knows nothing about what the facts came from, so it works for anything versioned.</summary>
public static class FactDiff
{
    // Where a fact has no level, so facts with and without one share a dictionary.
    private const short NoLevel = 0;

    // Compared word by word, so a small change stands out in a long sentence.
    private static readonly HashSet<ChangeProperty> Prose = [ChangeProperty.SetBonusDescription, ChangeProperty.UpgradeEffect];

    /// <summary>The facts that change together: a stat's value at each level, or one mechanic.</summary>
    private sealed record Group(ChangeProperty Property, string? Name);

    /// <summary>What changed from one version to the next, ordered by property, then by the stat's or mechanic's name.</summary>
    public static List<Change> Compare(List<Fact> before, List<Fact> after)
    {
        List<Fact> was = before.Where(fact => !string.IsNullOrEmpty(fact.Value)).ToList();
        List<Fact> now = after.Where(fact => !string.IsNullOrEmpty(fact.Value)).ToList();
        HashSet<short> levels = was.Concat(now).Where(fact => fact.Level is not null).Select(fact => fact.Level!.Value).ToHashSet();
        List<Group> groups = was.Concat(now)
            .Select(fact => new Group(fact.Property, fact.Name))
            .Distinct()
            .OrderBy(group => group.Property)
            .ThenBy(group => group.Name, StringComparer.Ordinal)
            .ToList();

        List<Change> changes = [];
        foreach (Group group in groups)
        {
            Dictionary<short, Fact> old = was.Where(fact => new Group(fact.Property, fact.Name) == group).ToDictionary(fact => fact.Level ?? NoLevel);
            Dictionary<short, Fact> current = now.Where(fact => new Group(fact.Property, fact.Name) == group).ToDictionary(fact => fact.Level ?? NoLevel);
            List<ChangeValue> values = old.Keys.Union(current.Keys)
                .Order()
                .Select(level => new ChangeValue(level == NoLevel ? null : level, old.GetValueOrDefault(level)?.Value, current.GetValueOrDefault(level)?.Value, null))
                .Where(value => value.Before != value.After)
                .ToList();

            if (values.Count == 0)
            {
                continue;
            }

            ChangeKind kind = old.Count == 0 ? ChangeKind.Added : current.Count == 0 ? ChangeKind.Removed : ChangeKind.Changed;
            Unit? unit = current.Values.Concat(old.Values).First().Unit;
            changes.Add(new Change(group.Property, kind, null, group.Name, unit, Describe(group.Property, values, levels.Count)));
        }

        return changes;
    }

    private static List<ChangeValue> Describe(ChangeProperty property, List<ChangeValue> values, int levelCount)
    {
        // A change that's the same at every level is shown once. An upgrade keeps its level, as it's what reaching that level brings.
        if (property != ChangeProperty.UpgradeEffect
            && values[0].Level is not null
            && values.Count == levelCount
            && values.All(value => value.Before == values[0].Before && value.After == values[0].After))
        {
            values = [values[0] with { Level = null }];
        }

        if (Prose.Contains(property))
        {
            return values.Select(value => new ChangeValue(value.Level, null, null, WordDiff.Compare(value.Before, value.After))).ToList();
        }

        return values;
    }
}
