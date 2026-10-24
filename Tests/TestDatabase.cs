using Microsoft.EntityFrameworkCore;
using Npgsql;
using Testcontainers.PostgreSql;
using Tower.Server.Utilities;

namespace Tower.Server.Tests;

/// <summary>One throwaway Postgres container per test run, with the schema built by the migrations in Database/Migrations.</summary>
[SetUpFixture]
public class TestDatabase
{
    /// <summary>Left out of the schema, because tests start empty and load it themselves with <see cref="SeedAsync"/>.</summary>
    private const string SeedMigration = "V2__Seed";

    private static PostgreSqlContainer? _container;

    public static string ConnectionString =>
        _container?.GetConnectionString()
        ?? throw new InvalidOperationException("The test database has not been started.");

    [OneTimeSetUp]
    public async Task StartAsync()
    {
        _container = new PostgreSqlBuilder("postgres:18-alpine").Build();
        await _container.StartAsync();

        await using NpgsqlConnection connection = new(ConnectionString);
        await connection.OpenAsync();

        // Flyway applies these in production; here they run in version order, without the seed.
        string folder = Path.Combine(AppContext.BaseDirectory, "Database", "Migrations");
        foreach (string script in Directory.GetFiles(folder, "V*.sql").OrderBy(VersionOf))
        {
            if (Path.GetFileNameWithoutExtension(script) == SeedMigration)
            {
                continue;
            }

            await using NpgsqlCommand command = new(await File.ReadAllTextAsync(script), connection);
            await command.ExecuteNonQueryAsync();
        }
    }

    /// <summary>Loads Database/Migrations/V2__Seed.sql through the context's connection, inside its transaction if it has one.</summary>
    public static async Task SeedAsync(TowerDbContext db)
    {
        string script = await File.ReadAllTextAsync(Path.Combine(AppContext.BaseDirectory, "Database", "Migrations", $"{SeedMigration}.sql"));
        await using NpgsqlCommand seed = new NpgsqlCommand(script, (NpgsqlConnection)db.Database.GetDbConnection());
        await seed.ExecuteNonQueryAsync();
    }

    [OneTimeTearDown]
    public async Task StopAsync()
    {
        if (_container is not null)
        {
            await _container.DisposeAsync();
        }
    }

    private static int VersionOf(string script)
    {
        string name = Path.GetFileName(script);
        return int.Parse(name[1..name.IndexOf("__", StringComparison.Ordinal)]);
    }
}
