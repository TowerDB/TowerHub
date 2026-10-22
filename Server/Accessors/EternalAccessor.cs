using Microsoft.EntityFrameworkCore;
using Tower.Server.Models.Responses;
using Tower.Server.Utilities;
using Tower.Server.Utilities.Extensions;

namespace Tower.Server.Accessors;

public class EternalAccessor(TowerDbContext db)
{
    /// <summary>Each eternal as of the latest patch, ordered by name.</summary>
    public async Task<List<EternalDetails>> GetAllAsync(CancellationToken cancellationToken)
    {
        return await db.LatestEternalVersions.AsNoTracking()
            .OrderBy(latest => latest.Version.Name)
            .SelectDetails()
            .AsSplitQuery()
            .ToListAsync(cancellationToken);
    }

    /// <summary>Null when there's no such eternal.</summary>
    public async Task<int?> FindIdAsync(string slug, CancellationToken cancellationToken)
    {
        return await db.Eternals.AsNoTracking()
            .Where(eternal => eternal.Slug == slug)
            .Select(eternal => (int?)eternal.Id)
            .SingleOrDefaultAsync(cancellationToken);
    }
}
