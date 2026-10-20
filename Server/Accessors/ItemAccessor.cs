using Microsoft.EntityFrameworkCore;
using Tower.Server.Models.Responses;
using Tower.Server.Utilities;
using Tower.Server.Utilities.Extensions;

namespace Tower.Server.Accessors;

public class ItemAccessor(TowerDbContext db)
{
    /// <summary>Every item as of the latest patch, in the game or not, ordered by slot then name.</summary>
    public async Task<List<ItemDetails>> GetAllAsync(CancellationToken cancellationToken)
    {
        return await db.LatestItemVersions.AsNoTracking()
            .OrderBy(latest => latest.Item.Slot)
            .ThenBy(latest => latest.Version.Name)
            .SelectDetails()
            .AsSplitQuery()
            .ToListAsync(cancellationToken);
    }
}
