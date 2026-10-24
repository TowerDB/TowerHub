using Microsoft.EntityFrameworkCore;
using Tower.Server.Models.Responses;
using Tower.Server.Utilities;
using Tower.Server.Utilities.Extensions;

namespace Tower.Server.Accessors;

public class ItemAccessor(TowerDbContext db)
{
    /// <summary>Every item in the game as of the latest patch, ordered by slot then name.</summary>
    public async Task<List<ItemDetails>> GetAllActiveAsync(CancellationToken cancellationToken)
    {
        return await db.LatestItemVersions.AsNoTracking()
            .Where(latest => latest.Version.IsActive)
            .OrderBy(latest => latest.Item.Slot)
            .ThenBy(latest => latest.Version.Name)
            .SelectDetails()
            .AsSplitQuery()
            .ToListAsync(cancellationToken);
    }
}
