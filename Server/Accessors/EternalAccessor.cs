using System.Linq.Expressions;
using Microsoft.EntityFrameworkCore;
using Tower.Server.Models;

namespace Tower.Server.Accessors;

public class EternalAccessor(TowerDbContext db)
{
    // An expression rather than a method, so EF Core can translate it into each query that uses it.
    private static readonly Expression<Func<AbilityVersion, AbilityDetails>> ToAbilityDetails = ability => new AbilityDetails(
        ability.Name,
        ability.Description,
        ability.Mechanics.OrderBy(mechanic => mechanic.UnlockedAtLevel)
            .ThenBy(mechanic => mechanic.Mechanic.Name)
            .Select(mechanic => new AbilityMechanicSummary(mechanic.Mechanic.Name, mechanic.Mechanic.Definition, mechanic.UnlockedAtLevel))
            .ToList(),
        ability.Levels.OrderBy(level => level.Level)
            .Select(level => new AbilityLevelDetails(
                level.Level,
                level.DamageText,
                level.UpgradeEffect,
                level.Stats.OrderBy(stat => stat.Stat.Name)
                    .Select(stat => new AbilityStatValue(stat.Stat.Name, stat.Stat.Unit, stat.Value))
                    .ToList()))
            .ToList());

    /// <summary>Each eternal as of the latest patch, ordered by name.</summary>
    public async Task<List<EternalSummary>> GetSummariesAsync(CancellationToken cancellationToken)
    {
        return await db.LatestEternalVersions.AsNoTracking()
            .OrderBy(latest => latest.Version.Name)
            .Select(latest => new EternalSummary(latest.Eternal.Slug, latest.Version.Name, latest.Version.Title, latest.Version.IsActive))
            .ToListAsync(cancellationToken);
    }

    /// <summary>The eternal with this slug as of the latest patch, or null if there's no such eternal.</summary>
    public async Task<EternalDetails?> GetDetailsAsync(string slug, CancellationToken cancellationToken)
    {
        LatestEternalVersion? eternal = await db.LatestEternalVersions.AsNoTracking()
            .Include(latest => latest.Eternal)
            .Include(latest => latest.Version)
            .SingleOrDefaultAsync(latest => latest.Eternal.Slug == slug, cancellationToken);
        
        if (eternal is null)
        {
            return null;
        }

        AbilityDetails? ability = await db.LatestAbilityVersions.AsNoTracking()
            .Where(latest => latest.AbilityId == eternal.Eternal.AbilityId)
            .Select(latest => latest.Version)
            .Select(ToAbilityDetails)
            .AsSplitQuery()
            .SingleOrDefaultAsync(cancellationToken);

        List<EternalItem> items = await db.LatestItemVersions.AsNoTracking()
            .Where(latest => latest.Item.EternalId == eternal.EternalId && latest.Version.IsActive)
            .OrderBy(latest => latest.Item.Slot)
            .ThenBy(latest => latest.Version.Name)
            .Select(latest => new EternalItem(
                latest.Item.Slug,
                latest.Version.Name,
                latest.Item.Slot,
                latest.Version.Lore,
                latest.Item.Abilities.Where(link => link.Ability.Latest != null)
                    .OrderBy(link => link.IsSecondary)
                    .Select(link => link.Ability.Latest!.Version)
                    .AsQueryable()
                    .Select(ToAbilityDetails)
                    .ToList()))
            .AsSplitQuery()
            .ToListAsync(cancellationToken);

        return new EternalDetails(
            eternal.Eternal.Slug,
            eternal.Version.Name,
            eternal.Version.Title,
            eternal.Version.Description,
            eternal.Version.SetBonusName,
            eternal.Version.SetBonusDescription,
            eternal.Version.IsActive,
            ability,
            items);
    }
}
