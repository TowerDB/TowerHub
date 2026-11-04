using Tower.Server.Enums;
using Tower.Server.Models.Entities;
using Tower.Server.Models.Histories;
using Tower.Server.Models.Items;
using Tower.Server.Models.Responses;
using Tower.Server.Utilities.Changelogs;

namespace Tower.Server.Utilities.Extensions;

public static class ItemExtensions
{
    /// <summary>Stands in for an eternal's slug in the eternal filter, to keep the echo items.</summary>
    public const string EchoFilter = "echo";

    /// <summary>The items that pass the filters, in their order.</summary>
    public static IEnumerable<ItemDetails> Matching(this IEnumerable<ItemDetails> items, ItemFilters filters)
    {
        return items.Where(item =>
            (filters.Search is null || item.Name.Contains(filters.Search, StringComparison.OrdinalIgnoreCase))
            && (filters.Slot is null || item.Slot == filters.Slot)
            && (filters.EternalSlug is null || (filters.EternalSlug == EchoFilter ? IsEcho(item) : item.EternalSlug == filters.EternalSlug))
            && filters.Mechanics.All(name => item.Abilities.Any(ability => ability.Mechanics.Any(mechanic => string.Equals(mechanic.Name, name, StringComparison.OrdinalIgnoreCase)))));
    }

    /// <summary>An item with no eternal, other than an anchor or consumable.</summary>
    private static bool IsEcho(ItemDetails item)
    {
        return item.EternalSlug is null && item.Slot != ItemSlot.Anchor && item.Slot != ItemSlot.Consumable;
    }

    /// <summary>The item as it's listed. The eternals give the name of the item's.</summary>
    public static ItemSummary ToSummary(this ItemDetails item, IEnumerable<EternalDetails> eternals)
    {
        List<AbilityMechanicSummary> mechanics = item.Abilities
            .SelectMany(ability => ability.Mechanics)
            .GroupBy(mechanic => mechanic.Name)
            .Select(group => group.First())
            .OrderBy(mechanic => mechanic.Name, StringComparer.OrdinalIgnoreCase)
            .ToList();
        string? eternalName = eternals.FirstOrDefault(eternal => eternal.Slug == item.EternalSlug)?.Name;
        return new ItemSummary(item.Slug, item.Name, item.Slot, item.EternalSlug, eternalName, mechanics);
    }

    /// <summary>Turns an item's history into a changelog subject, with the history of each of its abilities.</summary>
    public static Subject ToSubject(this ItemHistory item, Dictionary<int, List<IVersionSnapshot>> abilities)
    {
        return new Subject(
            ChangelogSubjectKind.Item,
            item.Slug,
            [.. item.Versions],
            item.AbilityIds.Select(id => abilities[id]).ToList());
    }

    /// <summary>Builds an item's changelog from the history of the item and its abilities.</summary>
    public static List<ChangelogPatch> ToChangelog(this ItemHistory item, List<Patch> patches, Dictionary<int, List<IVersionSnapshot>> abilities)
    {
        return ChangelogBuilder.Build(patches, [item.ToSubject(abilities)]);
    }

    /// <summary>Projects each item into a snapshot of every one of its versions, for its changelog and for builds.</summary>
    public static IQueryable<ItemHistory> SelectHistories(this IQueryable<Item> items)
    {
        return items.Select(item => new ItemHistory(
            item.Id,
            item.Slug,
            item.Slot,
            item.EternalId,
            item.Abilities.OrderBy(link => link.IsSecondary).Select(link => link.AbilityId).ToList(),
            item.Versions.Select(version => new ItemSnapshot(
                version.PatchId,
                version.Name,
                version.Description,
                version.Lore,
                version.MaxStackCount,
                version.IsActive)).ToList()));
    }

    /// <summary>Projects each item's latest version into its details, with its primary ability first, then a weapon's secondary.</summary>
    public static IQueryable<ItemDetails> SelectDetails(this IQueryable<LatestItemVersion> items)
    {
        return items.Select(latest => new ItemDetails(
            latest.Item.Slug,
            latest.Version.Name,
            latest.Item.Slot,
            latest.Item.Eternal != null ? latest.Item.Eternal.Slug : null,
            latest.Version.Description,
            latest.Version.Lore,
            latest.Version.MaxStackCount,
            latest.Item.Abilities.Where(link => link.Ability.Latest != null)
                .OrderBy(link => link.IsSecondary)
                .Select(link => link.Ability.Latest!.Version)
                .AsQueryable()
                .Select(Expressions.ToAbilityDetails)
                .ToList()));
    }
}
