using Tower.Server.Models.Entities;
using Tower.Server.Models.Responses;

namespace Tower.Server.Utilities.Extensions;

public static class EternalExtensions
{
    /// <summary>Projects each eternal's latest version into its details, with its core ability and its items that are in the game.</summary>
    public static IQueryable<EternalDetails> SelectDetails(this IQueryable<LatestEternalVersion> eternals)
    {
        return eternals.Select(latest => new EternalDetails(
            latest.Eternal.Slug,
            latest.Version.Name,
            latest.Version.Title,
            latest.Version.Description,
            latest.Version.SetBonusName,
            latest.Version.SetBonusDescription,
            latest.Version.IsActive,
            // Ability.Latest is a single row, so the projection runs over the version it points at in Versions instead.
            latest.Eternal.Ability.Versions.Where(version => version.Id == latest.Eternal.Ability.Latest!.AbilityVersionId)
                .AsQueryable()
                .Select(Expressions.ToAbilityDetails)
                .FirstOrDefault(),
            latest.Eternal.Items.Where(item => item.Latest != null && item.Latest.Version.IsActive)
                .OrderBy(item => item.Slot)
                .ThenBy(item => item.Latest!.Version.Name)
                .Select(item => new EternalItem(
                    item.Slug,
                    item.Latest!.Version.Name,
                    item.Slot,
                    item.Latest!.Version.Lore,
                    item.Abilities.Where(link => link.Ability.Latest != null)
                        .OrderBy(link => link.IsSecondary)
                        .Select(link => link.Ability.Latest!.Version)
                        .AsQueryable()
                        .Select(Expressions.ToAbilityDetails)
                        .ToList()))
                .ToList()));
    }
}
