using Tower.Server.Models.Entities;
using Tower.Server.Models.Responses;

namespace Tower.Server.Utilities.Extensions;

public static class ItemExtensions
{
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
            latest.Version.IsActive,
            latest.Item.Abilities.Where(link => link.Ability.Latest != null)
                .OrderBy(link => link.IsSecondary)
                .Select(link => link.Ability.Latest!.Version)
                .AsQueryable()
                .Select(Expressions.ToAbilityDetails)
                .ToList()));
    }
}
