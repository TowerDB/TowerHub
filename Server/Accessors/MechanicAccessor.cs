using Microsoft.EntityFrameworkCore;
using Tower.Server.Models.Responses;
using Tower.Server.Utilities;

namespace Tower.Server.Accessors;

public class MechanicAccessor(TowerDbContext db)
{
    /// <summary>Every glossary term, ordered by name.</summary>
    public async Task<List<MechanicDetails>> GetAllAsync(CancellationToken cancellationToken)
    {
        return await db.Mechanics.AsNoTracking()
            .OrderBy(mechanic => mechanic.Name)
            .Select(mechanic => new MechanicDetails(mechanic.Name, mechanic.Definition))
            .ToListAsync(cancellationToken);
    }
}
