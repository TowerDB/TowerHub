using Microsoft.EntityFrameworkCore;
using Tower.Server.Models;

namespace Tower.Server.Accessors;

/// <summary>Add a DbSet here for each table in Database/Tables.</summary>
public class TowerDbContext(DbContextOptions<TowerDbContext> options) : DbContext(options)
{
    public DbSet<Patch> Patches => Set<Patch>();
    public DbSet<Eternal> Eternals => Set<Eternal>();
    public DbSet<EternalVersion> EternalVersions => Set<EternalVersion>();
    public DbSet<Item> Items => Set<Item>();
    public DbSet<ItemAbility> ItemAbilities => Set<ItemAbility>();
    public DbSet<ItemVersion> ItemVersions => Set<ItemVersion>();
    public DbSet<Ability> Abilities => Set<Ability>();
    public DbSet<AbilityVersion> AbilityVersions => Set<AbilityVersion>();
    public DbSet<AbilityLevel> AbilityLevels => Set<AbilityLevel>();
    public DbSet<Mechanic> Mechanics => Set<Mechanic>();
    public DbSet<AbilityMechanic> AbilityMechanics => Set<AbilityMechanic>();
    public DbSet<Stat> Stats => Set<Stat>();
    public DbSet<AbilityStat> AbilityStats => Set<AbilityStat>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        // The game's E number, not a database identity.
        modelBuilder.Entity<Eternal>().Property(eternal => eternal.Id).ValueGeneratedNever();

        modelBuilder.Entity<ItemAbility>().HasKey(ability => new { ability.ItemId, ability.IsSecondary });
        modelBuilder.Entity<AbilityMechanic>().HasKey(mechanic => new { mechanic.AbilityVersionId, mechanic.MechanicId });
        modelBuilder.Entity<AbilityStat>().HasKey(stat => new { stat.AbilityLevelId, stat.StatId });
    }
}
