using DotNet.Testcontainers.Containers;
using Microsoft.EntityFrameworkCore;
using Npgsql;
using Testcontainers.PostgreSql;
using Tower.Server.Utilities;

namespace Tower.Server.Tests;

/// <summary>One throwaway Postgres container per test run, with the schema built by the migrations in Database/Migrations.</summary>
[SetUpFixture]
public class TestDatabase
{
    /// <summary>
    /// What the migrations load, which tests start without and load themselves with <see cref="SeedAsync"/>: the game data
    /// V2__Seed.sql adds and the migrations after it convert.
    /// </summary>
    private static readonly string[] SeededTables =
    [
        "Patches", "Mechanics", "Stats", "Abilities", "AbilityVersions", "AbilityLevels", "AbilityStats", "AbilityMechanics",
        "AbilityAttacks", "Eternals", "EternalVersions", "Items", "ItemVersions", "ItemAbilities",
    ];

    private static PostgreSqlContainer? _container;
    private static string _seed = "";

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

        // Flyway applies these in production; here they run in version order, the seed and what converts it included.
        string folder = Path.Combine(AppContext.BaseDirectory, "Database", "Migrations");
        foreach (string script in Directory.GetFiles(folder, "V*.sql").OrderBy(VersionOf))
        {
            await using NpgsqlCommand command = new(await File.ReadAllTextAsync(script), connection);
            await command.ExecuteNonQueryAsync();
        }

        // Keeps the game data as the migrations left it, then empties it, as tests start with an empty database.
        List<string> arguments = ["pg_dump", "-U", "postgres", "-d", "postgres", "--data-only", "--inserts", "--rows-per-insert=500"];
        arguments.AddRange(SeededTables.SelectMany(table => new[] { "-t", $"\"{table}\"" }));
        ExecResult dump = await _container.ExecAsync(arguments);
        if (dump.ExitCode != 0)
        {
            throw new InvalidOperationException($"Couldn't read the seeded game data: {dump.Stderr}");
        }

        // pg_dump wraps its output in psql commands (\restrict) and session settings, such as an empty search path, that would
        // outlast the script on the test's connection.
        _seed = string.Join('\n', dump.Stdout.Split('\n').Where(line => !line.StartsWith('\\') && !line.StartsWith("SET ") && !line.StartsWith("SELECT pg_catalog.set_config")));

        await using NpgsqlCommand empty = new($"truncate table {string.Join(", ", SeededTables.Select(table => $"\"{table}\""))} restart identity cascade", connection);
        await empty.ExecuteNonQueryAsync();
    }

    /// <summary>Loads the game data the migrations add through the context's connection, inside its transaction if it has one.</summary>
    public static async Task SeedAsync(TowerDbContext db)
    {
        await using NpgsqlCommand seed = new(_seed, (NpgsqlConnection)db.Database.GetDbConnection());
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
