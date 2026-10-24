using Tower.Server.Models.Entities;
using Tower.Server.Models.Histories;
using Tower.Server.Utilities.Changelogs;

namespace Tower.Server.Utilities.Extensions;

public static class AbilityExtensions
{
    /// <summary>Projects each ability into every one of its versions, oldest first, with the patch each came from.</summary>
    public static IQueryable<AbilityHistory> SelectHistories(this IQueryable<Ability> abilities)
    {
        return abilities.Select(ability => new AbilityHistory(
            ability.Id,
            ability.Versions.OrderBy(version => version.Id).Select(version => version.PatchId).ToList(),
            ability.Versions.OrderBy(version => version.Id).AsQueryable().Select(Expressions.ToAbilityDetails).ToList()));
    }

    /// <summary>Pairs each version with its patch, which works as both lists are in the same order.</summary>
    public static List<IVersionSnapshot> ToSnapshots(this AbilityHistory ability)
    {
        return ability.PatchIds
            .Zip(ability.Versions, (patchId, version) => (IVersionSnapshot)new AbilitySnapshot(patchId, version))
            .ToList();
    }
}
