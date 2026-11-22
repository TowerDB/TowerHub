using Microsoft.AspNetCore.DataProtection.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;
using Tower.Server.Models.Entities;

namespace Tower.Server.Utilities;

/// <summary>Add a DbSet here for each table and view a Database/Migrations script creates.</summary>
public class TowerDbContext(DbContextOptions<TowerDbContext> options) : DbContext(options), IDataProtectionKeyContext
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
    public DbSet<AbilityAttack> AbilityAttacks => Set<AbilityAttack>();
    public DbSet<Mechanic> Mechanics => Set<Mechanic>();
    public DbSet<AbilityMechanic> AbilityMechanics => Set<AbilityMechanic>();
    public DbSet<Stat> Stats => Set<Stat>();
    public DbSet<AbilityStat> AbilityStats => Set<AbilityStat>();
    public DbSet<User> Users => Set<User>();
    public DbSet<Badge> Badges => Set<Badge>();
    public DbSet<UserBadge> UserBadges => Set<UserBadge>();
    public DbSet<Guide> Guides => Set<Guide>();
    public DbSet<Build> Builds => Set<Build>();
    public DbSet<BuildTag> BuildTags => Set<BuildTag>();
    public DbSet<NewsArticle> NewsArticles => Set<NewsArticle>();
    public DbSet<NewsComment> NewsComments => Set<NewsComment>();
    public DbSet<GuideComment> GuideComments => Set<GuideComment>();
    public DbSet<BuildComment> BuildComments => Set<BuildComment>();
    public DbSet<GuideRating> GuideRatings => Set<GuideRating>();
    public DbSet<BuildRating> BuildRatings => Set<BuildRating>();
    public DbSet<GuideReport> GuideReports => Set<GuideReport>();
    public DbSet<BuildReport> BuildReports => Set<BuildReport>();
    public DbSet<NewsCommentReport> NewsCommentReports => Set<NewsCommentReport>();
    public DbSet<GuideCommentReport> GuideCommentReports => Set<GuideCommentReport>();
    public DbSet<BuildCommentReport> BuildCommentReports => Set<BuildCommentReport>();
    public DbSet<Clip> Clips => Set<Clip>();
    public DbSet<ClipRating> ClipRatings => Set<ClipRating>();
    public DbSet<ClipReport> ClipReports => Set<ClipReport>();
    public DbSet<LatestEternalVersion> LatestEternalVersions => Set<LatestEternalVersion>();
    public DbSet<LatestItemVersion> LatestItemVersions => Set<LatestItemVersion>();
    public DbSet<LatestAbilityVersion> LatestAbilityVersions => Set<LatestAbilityVersion>();
    public DbSet<ReportTally> ReportTallies => Set<ReportTally>();
    /// <summary>ASP.NET's own entity, which only it reads and writes, so it isn't in Models/Entities.</summary>
    public DbSet<DataProtectionKey> DataProtectionKeys => Set<DataProtectionKey>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        // The game's E number, not a database identity.
        modelBuilder.Entity<Eternal>().Property(eternal => eternal.Id).ValueGeneratedNever();
        modelBuilder.Entity<ItemAbility>().HasKey(ability => new { ability.ItemId, ability.IsSecondary });
        modelBuilder.Entity<AbilityMechanic>().HasKey(mechanic => new { mechanic.AbilityVersionId, mechanic.MechanicId });
        modelBuilder.Entity<AbilityAttack>().HasKey(attack => new { attack.AbilityLevelId, attack.Sequence, attack.Hit });
        modelBuilder.Entity<AbilityStat>().HasKey(stat => new { stat.AbilityLevelId, stat.StatId });
        modelBuilder.Entity<BuildTag>().HasKey(tag => new { tag.BuildId, tag.Tag });
        modelBuilder.Entity<UserBadge>().HasKey(earned => new { earned.UserId, earned.BadgeId });
        modelBuilder.Entity<User>().HasOne(user => user.DisplayedBadge).WithMany().HasForeignKey(user => user.DisplayedBadgeId);
        modelBuilder.Entity<GuideRating>().HasKey(rating => new { rating.GuideId, rating.UserId });
        modelBuilder.Entity<BuildRating>().HasKey(rating => new { rating.BuildId, rating.UserId });
        modelBuilder.Entity<GuideReport>().HasKey(report => new { report.GuideId, report.ReporterId });
        modelBuilder.Entity<BuildReport>().HasKey(report => new { report.BuildId, report.ReporterId });
        modelBuilder.Entity<NewsCommentReport>().HasKey(report => new { report.CommentId, report.ReporterId });
        modelBuilder.Entity<GuideCommentReport>().HasKey(report => new { report.CommentId, report.ReporterId });
        modelBuilder.Entity<BuildCommentReport>().HasKey(report => new { report.CommentId, report.ReporterId });
        modelBuilder.Entity<ClipRating>().HasKey(rating => new { rating.ClipId, rating.UserId });
        modelBuilder.Entity<ClipReport>().HasKey(report => new { report.ClipId, report.ReporterId });
        // The view names each target as text, not a Postgres enum.
        modelBuilder.Entity<ReportTally>(tally =>
        {
            tally.ToView("ReportTallies").HasKey(row => new { row.Target, row.TargetId });
            tally.Property(row => row.Target).HasConversion<string>();
        });

        modelBuilder.Entity<LatestEternalVersion>(latest =>
        {
            latest.ToView("LatestEternalVersions").HasKey(row => row.EternalId);
            latest.HasOne(row => row.Eternal).WithOne(eternal => eternal.Latest).HasForeignKey<LatestEternalVersion>(row => row.EternalId);
            latest.HasOne(row => row.Version).WithOne().HasForeignKey<LatestEternalVersion>(row => row.EternalVersionId);
        });
        modelBuilder.Entity<LatestItemVersion>(latest =>
        {
            latest.ToView("LatestItemVersions").HasKey(row => row.ItemId);
            latest.HasOne(row => row.Item).WithOne(item => item.Latest).HasForeignKey<LatestItemVersion>(row => row.ItemId);
            latest.HasOne(row => row.Version).WithOne().HasForeignKey<LatestItemVersion>(row => row.ItemVersionId);
        });
        modelBuilder.Entity<LatestAbilityVersion>(latest =>
        {
            latest.ToView("LatestAbilityVersions").HasKey(row => row.AbilityId);
            latest.HasOne(row => row.Ability).WithOne(ability => ability.Latest).HasForeignKey<LatestAbilityVersion>(row => row.AbilityId);
            latest.HasOne(row => row.Version).WithOne().HasForeignKey<LatestAbilityVersion>(row => row.AbilityVersionId);
        });
    }
}
