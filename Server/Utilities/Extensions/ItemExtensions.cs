using Tower.Server.Enums;
using Tower.Server.Models.Entities;
using Tower.Server.Models.Histories;
using Tower.Server.Models.Responses;
using Tower.Server.Utilities.Changelogs;

namespace Tower.Server.Utilities.Extensions;

public static class ItemExtensions
{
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
