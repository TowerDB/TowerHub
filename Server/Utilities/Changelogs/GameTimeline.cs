using Tower.Server.Enums;
using Tower.Server.Models.Entities;
using Tower.Server.Models.Histories;
using Tower.Server.Models.Responses;

namespace Tower.Server.Utilities.Changelogs;

/// <summary>
/// The game's history, indexed to read an item as of any patch and to compare it with its latest version. A build reads
/// its items as of the patch it's locked to, and lists what has changed since.
/// </summary>
public class GameTimeline
{
    private const int SetBonusItemCount = 2;

    private readonly Dictionary<int, Patch> _patches;
    private readonly Dictionary<int, int> _positions;
    private readonly Dictionary<int, ItemHistory> _items;
    private readonly Dictionary<string, ItemHistory> _itemsBySlug;
    private readonly Dictionary<int, EternalHistory> _eternals;
    private readonly Dictionary<int, List<IVersionSnapshot>> _abilities;

    /// <summary>The latest patch, which a build is locked to when it's saved. Null until the first patch is imported.</summary>
    public Patch? CurrentPatch { get; }

    public GameTimeline(GameHistory history)
    {
        _patches = history.Patches.ToDictionary(patch => patch.Id);
        _positions = history.Patches.Index().ToDictionary(patch => patch.Item.Id, patch => patch.Index);
        _items = history.Items.ToDictionary(item => item.Id);
        _itemsBySlug = history.Items.ToDictionary(item => item.Slug, StringComparer.Ordinal);
        _eternals = history.Eternals.ToDictionary(eternal => eternal.Id);
        _abilities = history.Abilities;
        CurrentPatch = history.Patches.LastOrDefault();
    }

    /// <summary>Null when there's no such item.</summary>
    public int? FindItemId(string slug)
    {
        return _itemsBySlug.TryGetValue(slug, out ItemHistory? item) ? item.Id : null;
    }

    public ItemSlot SlotOf(int itemId)
    {
        return _items[itemId].Slot;
    }

    /// <summary>As of the latest patch.</summary>
    public string NameOf(int itemId)
    {
        return Latest(_items[itemId].Versions)!.Name;
    }

    /// <summary>Whether the item is in the game as of the latest patch. Its eternal leaving rotation doesn't take it out.</summary>
    public bool IsInGame(int itemId)
    {
        return Latest(_items[itemId].Versions)!.IsActive;
    }

    /// <summary>Whether the item has no eternal, or its eternal is in rotation as of the latest patch.</summary>
    public bool IsEternalInRotation(int itemId)
    {
        return _items[itemId].EternalId is not int eternalId || Latest(_eternals[eternalId].Versions)!.IsActive;
    }

    public string VersionOf(int patchId)
    {
        return _patches[patchId].Version;
    }

    /// <summary>The item as it was in the patch, with each ability it had then, primary first.</summary>
    public ItemDetails ItemAsOf(int itemId, int patchId)
    {
        ItemHistory item = _items[itemId];
        int position = _positions[patchId];
        ItemSnapshot version = VersionAsOf(item, position);
        List<AbilityDetails> abilities = item.AbilityIds
            .Select(abilityId => AsOf(_abilities[abilityId], position))
            .OfType<AbilitySnapshot>()
            .Select(snapshot => snapshot.Ability)
            .ToList();
        string? eternalSlug = item.EternalId is int eternalId ? _eternals[eternalId].Slug : null;

        return new ItemDetails(item.Slug, version.Name, item.Slot, eternalSlug, version.Description, version.Lore, version.MaxStackCount, abilities);
    }

    /// <summary>The item's slug and its name as of the patch, for a list that has no use for its abilities.</summary>
    public BuildSummaryItem ItemSummaryAsOf(int itemId, int patchId)
    {
        ItemHistory item = _items[itemId];
        return new BuildSummaryItem(item.Slug, VersionAsOf(item, _positions[patchId]).Name);
    }

    /// <summary>The set bonus of each eternal that at least two of the items belong to, as it was in the patch, in the order of the items.</summary>
    public List<BuildSetBonus> SetBonusesAsOf(IEnumerable<int> itemIds, int patchId)
    {
        int position = _positions[patchId];
        List<ItemHistory> items = itemIds.Distinct().Select(itemId => _items[itemId]).ToList();

        return EternalsWithSetBonus(items).Select(eternal =>
        {
            EternalSnapshot version = AsOf(eternal.Versions, position) ?? eternal.Versions.MinBy(snapshot => _positions[snapshot.PatchId])!;
            return new BuildSetBonus(eternal.Slug, version.Name, version.SetBonusName, version.SetBonusDescription);
        }).ToList();
    }

    /// <summary>
    /// What has changed since the patch: each item and its abilities, then the set bonus of each eternal that at least two
    /// of the items belong to, in the order of the items. Each is compared straight from its version as of the patch to its latest, so a change
    /// that was later undone doesn't count. Leaving the game or rotation isn't listed.
    /// </summary>
    public List<ChangelogSubject> ChangesSince(IEnumerable<int> itemIds, int patchId)
    {
        int position = _positions[patchId];
        List<ItemHistory> items = itemIds.Distinct().Select(itemId => _items[itemId]).ToList();
        List<ChangelogSubject> subjects = [];
        foreach (ItemHistory item in items)
        {
            List<Change> changes = Compare(item.Versions, position);
            foreach (int abilityId in item.AbilityIds)
            {
                changes.AddRange(CompareAbility(_abilities[abilityId], position, item.AbilityIds.Count > 1));
            }

            AddSubject(subjects, ChangelogSubjectKind.Item, item.Slug, Latest(item.Versions)!.Name, changes);
        }

        foreach (EternalHistory eternal in EternalsWithSetBonus(items))
        {
            AddSubject(subjects, ChangelogSubjectKind.Eternal, eternal.Slug, Latest(eternal.Versions)!.Name, Compare(eternal.Versions, position));
        }

        return subjects;
    }

    // The set bonus only applies with two of the eternal's items, so one item doesn't make a build depend on it.
    private IEnumerable<EternalHistory> EternalsWithSetBonus(List<ItemHistory> items)
    {
        return items.Select(item => item.EternalId)
            .OfType<int>()
            .GroupBy(eternalId => eternalId)
            .Where(group => group.Count() >= SetBonusItemCount)
            .Select(group => _eternals[group.Key]);
    }

    // A build is saved only with items that are in the game, so the item had a version by then. If not, its first stands in.
    private ItemSnapshot VersionAsOf(ItemHistory item, int position)
    {
        return AsOf(item.Versions, position) ?? item.Versions.MinBy(snapshot => _positions[snapshot.PatchId])!;
    }

    // An ability names itself on each change when its item has more than one, as in an item's changelog.
    private List<Change> CompareAbility(List<IVersionSnapshot> versions, int position, bool namesAbility)
    {
        IVersionSnapshot? latest = Latest(versions);
        if (latest is null)
        {
            return [];
        }
        else if (AsOf(versions, position) is null)
        {
            return [new Change(ChangeProperty.Ability, ChangeKind.Added, null, latest.Name, null, [])];
        }

        return Compare(versions, position).Select(change => change with { Ability = namesAbility ? latest.Name : null }).ToList();
    }

    private List<Change> Compare<T>(List<T> versions, int position) where T : class, IVersionSnapshot
    {
        T? before = AsOf(versions, position);
        T? after = Latest(versions);
        if (before is null || after is null)
        {
            return [];
        }

        return FactDiff.Compare(before.ToFacts(), after.ToFacts())
            .Where(change => change.Property != ChangeProperty.IsActive)
            .ToList();
    }

    private static void AddSubject(List<ChangelogSubject> subjects, ChangelogSubjectKind kind, string slug, string name, List<Change> changes)
    {
        if (changes.Count > 0)
        {
            subjects.Add(new ChangelogSubject(kind, slug, name, false, changes));
        }
    }

    /// <summary>The version released on or before the patch at the position, or null if there's none yet.</summary>
    private T? AsOf<T>(List<T> versions, int position) where T : class, IVersionSnapshot
    {
        return versions.Where(version => _positions[version.PatchId] <= position).MaxBy(version => _positions[version.PatchId]);
    }

    private T? Latest<T>(List<T> versions) where T : class, IVersionSnapshot
    {
        return versions.MaxBy(version => _positions[version.PatchId]);
    }
}
