using Tower.Server.Enums;
using Tower.Server.Models.Entities;
using Tower.Server.Models.Responses;
using Tower.Server.Utilities.Changelogs;

namespace Tower.Server.Utilities.Extensions;

public static class EternalExtensions
{
    /// <summary>Builds an eternal's changelog from the history of the eternal, its core ability and its items.</summary>
    public static List<ChangelogPatch> ToChangelog(this EternalHistory eternal, List<Patch> patches, ILookup<int?, ItemHistory> items, Dictionary<int, List<IVersionSnapshot>> abilities)
    {
        Subject eternalSubject = new(ChangelogSubjectKind.Eternal, eternal.Slug, [.. eternal.Versions], []);
        Subject abilitySubject = new(ChangelogSubjectKind.Ability, eternal.Slug, abilities[eternal.AbilityId], []);
        List<Subject> itemSubjects = items[eternal.Id].Select(item => item.ToSubject(abilities)).ToList();

        return ChangelogBuilder.Build(patches, [eternalSubject, abilitySubject, .. itemSubjects]);
    }

    /// <summary>Projects each eternal into a snapshot of every one of its versions, for building its changelog.</summary>
    public static IQueryable<EternalHistory> SelectHistories(this IQueryable<Eternal> eternals)
    {
        return eternals.Select(eternal => new EternalHistory(
            eternal.Id,
            eternal.Slug,
            eternal.AbilityId,
            eternal.Versions.Select(version => new EternalSnapshot(
                version.PatchId,
                version.Name,
                version.SetBonusDescription,
                version.IsActive)).ToList()));
    }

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
                .AsQueryable()
                .Select(Expressions.ToEternalItem)
                .ToList()));
    }
}
