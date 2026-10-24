using Tower.Server.Enums;
using Tower.Server.Models.Entities;
using Tower.Server.Models.Responses;

namespace Tower.Server.Utilities.Changelogs;

/// <summary>
/// Derives a changelog from versions rather than storing one. Each version is compared with the one before it, and the
/// changes are grouped by patch, newest first.
/// </summary>
public static class ChangelogBuilder
{
    /// <summary>A version broken into facts, with its patch's place in release order.</summary>
    private sealed record OrderedVersion(int Position, string Name, List<Fact> Facts);

    /// <param name="patches">Every patch, in release order. The first is where the history starts.</param>
    /// <param name="subjects">In the order each patch lists them.</param>
    public static List<ChangelogPatch> Build(List<Patch> patches, List<Subject> subjects)
    {
        Dictionary<int, int> positions = patches.Index().ToDictionary(patch => patch.Item.Id, patch => patch.Index);
        SortedDictionary<int, List<ChangelogSubject>> byPosition = new();
        foreach (Subject subject in subjects)
        {
            foreach (KeyValuePair<int, ChangelogSubject> entry in Describe(subject, positions))
            {
                if (!byPosition.TryGetValue(entry.Key, out List<ChangelogSubject>? entries))
                {
                    entries = [];
                    byPosition.Add(entry.Key, entries);
                }

                entries.Add(entry.Value);
            }
        }

        return byPosition.Reverse()
            .Select(entry => new ChangelogPatch(patches[entry.Key].Version, patches[entry.Key].ReleasedOn, entry.Value))
            .ToList();
    }

    /// <summary>The subject's entry for each patch that changed it, by the patch's position.</summary>
    private static Dictionary<int, ChangelogSubject> Describe(Subject subject, Dictionary<int, int> positions)
    {
        if (subject.Versions.Count == 0)
        {
            return new();
        }

        List<OrderedVersion> versions = Order(subject.Versions, positions);
        Dictionary<int, List<Change>> changes = new();
        int start = versions[0].Position;
        bool isNew = start > 0;
        if (isNew)
        {
            changes.Add(start, []);
        }

        AddChanges(changes, versions, null, false);
        foreach (List<IVersionSnapshot> ability in subject.Abilities.Where(ability => ability.Count > 0))
        {
            List<OrderedVersion> abilityVersions = Order(ability, positions);
            string name = NameOf(abilityVersions[^1]);
            if (abilityVersions[0].Position > start)
            {
                ChangesAt(changes, abilityVersions[0].Position).Add(new Change(ChangeProperty.Ability, ChangeKind.Added, null, name, null, []));
            }

            AddChanges(changes, abilityVersions, name, subject.Abilities.Count > 1);
        }

        string subjectName = NameOf(versions[^1]);
        return changes.ToDictionary(entry => entry.Key, entry => new ChangelogSubject(subject.Kind, subject.Slug, subjectName, isNew && entry.Key == start, entry.Value));
    }

    /// <summary>
    /// Adds what each version changed from the one before it. An item's ability names itself on each change when the item
    /// has more than one.
    /// </summary>
    private static void AddChanges(Dictionary<int, List<Change>> changes, List<OrderedVersion> versions, string? ability, bool namesAbility)
    {
        foreach ((OrderedVersion before, OrderedVersion after) in versions.Zip(versions.Skip(1)))
        {
            List<Change> found = FactDiff.Compare(before.Facts, after.Facts);
            if (found.Count > 0)
            {
                ChangesAt(changes, after.Position).AddRange(found.Select(change => change with
                {
                    Ability = namesAbility ? ability : null,
                }));
            }
        }
    }

    private static List<Change> ChangesAt(Dictionary<int, List<Change>> changes, int position)
    {
        if (!changes.TryGetValue(position, out List<Change>? atPosition))
        {
            atPosition = [];
            changes.Add(position, atPosition);
        }

        return atPosition;
    }

    private static List<OrderedVersion> Order(List<IVersionSnapshot> versions, Dictionary<int, int> positions)
    {
        return versions.Select(version => new OrderedVersion(positions[version.PatchId], version.Name, version.ToFacts()))
            .OrderBy(version => version.Position)
            .ToList();
    }

    private static string NameOf(OrderedVersion version)
    {
        return version.Name;
    }
}
