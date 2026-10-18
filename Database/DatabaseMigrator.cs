using System.Reflection;
using DbUp;
using DbUp.Engine;

namespace Tower.Database;

/// <summary>Applies any scripts in enums/ and tables/ that haven't run yet.</summary>
public static class DatabaseMigrator
{
    /// <summary>Matches the Postgres container in compose.yaml.</summary>
    public const string LocalConnectionString =
        "Host=localhost;Port=5432;Database=tower;Username=tower;Password=tower_dev";

    public static DatabaseUpgradeResult Upgrade(string connectionString)
    {
        // Scripts run in resource-name order, so enums/ always runs before tables/.
        var upgrader = DeployChanges.To
            .PostgresqlDatabase(connectionString)
            .WithScriptsEmbeddedInAssembly(Assembly.GetExecutingAssembly())
            .JournalToPostgresqlTable("public", "schema_versions")
            .WithTransactionPerScript()
            .LogToConsole()
            .Build();

        return upgrader.PerformUpgrade();
    }
}
