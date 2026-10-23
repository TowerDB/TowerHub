using Microsoft.EntityFrameworkCore;
using Tower.Server.Enums;
using Tower.Server.Models.Entities;
using Tower.Server.Models.Histories;
using Tower.Server.Models.Responses;
using Tower.Server.Utilities;
using Tower.Server.Utilities.Changelogs;
using Tower.Server.Utilities.Extensions;

namespace Tower.Server.Accessors;

public class ChangelogAccessor(TowerDbContext db)
{
    /// <summary>Each eternal's changelog, by slug: what each patch changed about the eternal, its core ability and its items.</summary>
    public async Task<Dictionary<string, List<ChangelogPatch>>> GetEternalChangelogsAsync(CancellationToken cancellationToken)
    {
        List<Patch> patches = await db.Patches.AsNoTracking().OrderBy(patch => patch.ReleasedOn).ThenBy(patch => patch.Id).ToListAsync(cancellationToken);
        List<EternalHistory> eternals = await db.Eternals.AsNoTracking().SelectHistories().AsSplitQuery().ToListAsync(cancellationToken);

        // Every one of an eternal's items, in the game or not, as leaving the game is itself a change.
        ILookup<int?, ItemHistory> items = (await db.Items.AsNoTracking()
            .Where(item => item.EternalId != null)
            .OrderBy(item => item.Slot)
            .ThenBy(item => item.Latest!.Version.Name)
            .SelectHistories()
            .AsSplitQuery()
            .ToListAsync(cancellationToken))
            .ToLookup(item => item.EternalId);

        Dictionary<int, List<IVersionSnapshot>> abilities = (await db.Abilities.AsNoTracking()
            .SelectHistories()
            .AsSplitQuery()
            .ToListAsync(cancellationToken))
            .ToDictionary(ability => ability.Id, ability => ability.ToSnapshots());

        return eternals.ToDictionary(eternal => eternal.Slug, eternal => eternal.ToChangelog(patches, items, abilities), StringComparer.Ordinal);
    }

    /// <summary>Each item's changelog, by slug: what each patch changed about the item and its abilities.</summary>
    public async Task<Dictionary<string, List<ChangelogPatch>>> GetItemChangelogsAsync(CancellationToken cancellationToken)
    {
        List<Patch> patches = await db.Patches.AsNoTracking().OrderBy(patch => patch.ReleasedOn).ThenBy(patch => patch.Id).ToListAsync(cancellationToken);
        List<ItemHistory> items = await db.Items.AsNoTracking().SelectHistories().AsSplitQuery().ToListAsync(cancellationToken);
        Dictionary<int, List<IVersionSnapshot>> abilities = (await db.Abilities.AsNoTracking()
            .SelectHistories()
            .AsSplitQuery()
            .ToListAsync(cancellationToken))
            .ToDictionary(ability => ability.Id, ability => ability.ToSnapshots());

        return items.ToDictionary(item => item.Slug, item => item.ToChangelog(patches, abilities), StringComparer.Ordinal);
    }
}
