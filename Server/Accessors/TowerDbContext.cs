using Microsoft.EntityFrameworkCore;

namespace Tower.Server.Accessors;

/// <summary>Add a DbSet here for each table in Database/tables.</summary>
public class TowerDbContext(DbContextOptions<TowerDbContext> options) : DbContext(options)
{
}
