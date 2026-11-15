using Microsoft.EntityFrameworkCore;
using Tower.Server.Models.Entities;
using Tower.Server.Models.Histories;
using Tower.Server.Utilities;
using Tower.Server.Utilities.Changelogs;
using Tower.Server.Utilities.Extensions;

namespace Tower.Server.Accessors;

public class HistoryAccessor(TowerDbContext db)
{
    /// <summary>The latest patch's version, or empty when there are no patches.</summary>
    public async Task<string> GetLatestVersionAsync(CancellationToken cancellationToken)
    {
        return await db.Patches.AsNoTracking()
            .OrderByDescending(patch => patch.ReleasedOn)
            .ThenByDescending(patch => patch.Id)
            .Select(patch => patch.Version)
            .FirstOrDefaultAsync(cancellationToken) ?? "";
    }

    /// <summary>Every version of every eternal, item and ability, in the game or not, as leaving the game is itself a change.</summary>
    public async Task<GameHistory> GetHistoryAsync(CancellationToken cancellationToken)
    {
        List<Patch> patches = await db.Patches.AsNoTracking().OrderBy(patch => patch.ReleasedOn).ThenBy(patch => patch.Id).ToListAsync(cancellationToken);
        List<EternalHistory> eternals = await db.Eternals.AsNoTracking().SelectHistories().AsSplitQuery().ToListAsync(cancellationToken);
        List<ItemHistory> items = await db.Items.AsNoTracking()
            .OrderBy(item => item.Slot)
            .ThenBy(item => item.Latest!.Version.Name)
            .SelectHistories()
            .AsSplitQuery()
            .ToListAsync(cancellationToken);
        Dictionary<int, List<IVersionSnapshot>> abilities = (await db.Abilities.AsNoTracking()
            .SelectHistories()
            .AsSplitQuery()
            .ToListAsync(cancellationToken))
            .ToDictionary(ability => ability.Id, ability => ability.ToSnapshots());

        return new GameHistory(patches, eternals, items, abilities);
    }
}
