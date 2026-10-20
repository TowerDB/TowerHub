using System.Text.RegularExpressions;
using Microsoft.EntityFrameworkCore;
using Npgsql;
using Testcontainers.PostgreSql;
using Tower.Server.Accessors;

namespace Tower.Server.Tests;

/// <summary>One throwaway Postgres container per test run, with the schema built from the scripts in Database/.</summary>
[SetUpFixture]
public partial class TestDatabase
{
    private static PostgreSqlContainer? _container;

    public static string ConnectionString =>
        _container?.GetConnectionString()
        ?? throw new InvalidOperationException("The test database has not been started.");

    [OneTimeSetUp]
    public async Task StartAsync()
    {
        _container = new PostgreSqlBuilder("postgres:18-alpine").Build();
        await _container.StartAsync();

        await using var connection = new NpgsqlConnection(ConnectionString);
        await connection.OpenAsync();

        var database = Path.Combine(AppContext.BaseDirectory, "Database");
        foreach (var script in Directory.GetFiles(Path.Combine(database, "Enums"), "*.sql").Order())
        {
            await RunAsync(connection, script);
        }

        var tables = Directory.GetFiles(Path.Combine(database, "Tables"), "*.sql")
            .ToDictionary(script => Path.GetFileNameWithoutExtension(script), StringComparer.Ordinal);
        foreach (var table in InReferenceOrder(tables))
        {
            await RunAsync(connection, tables[table]);
        }

        // Views read only tables, never each other, so any order works.
        foreach (var script in Directory.GetFiles(Path.Combine(database, "Views"), "*.sql").Order())
        {
            await RunAsync(connection, script);
        }
    }

    /// <summary>Loads Database/Seed.sql through the context's connection, inside its transaction if it has one.</summary>
    public static async Task SeedAsync(TowerDbContext db)
    {
        var script = await File.ReadAllTextAsync(Path.Combine(AppContext.BaseDirectory, "Database", "Seed.sql"));
        await using var seed = new NpgsqlCommand(script, (NpgsqlConnection)db.Database.GetDbConnection());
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

    private static async Task RunAsync(NpgsqlConnection connection, string script)
    {
        await using var command = new NpgsqlCommand(await File.ReadAllTextAsync(script), connection);
        try
        {
            await command.ExecuteNonQueryAsync();
        }
        catch (PostgresException exception)
        {
            throw new InvalidOperationException($"{Path.GetFileName(script)} failed: {exception.MessageText}", exception);
        }
    }

    /// <summary>Orders tables so each one comes after the tables it references. Relies on each script being named after its table.</summary>
    private static List<string> InReferenceOrder(Dictionary<string, string> scripts)
    {
        var ordered = new List<string>();
        var visiting = new HashSet<string>();

        void Visit(string table)
        {
            if (ordered.Contains(table))
            {
                return;
            }

            if (!visiting.Add(table))
            {
                throw new InvalidOperationException($"Tables reference each other in a cycle through {table}.");
            }

            foreach (Match match in References().Matches(File.ReadAllText(scripts[table])))
            {
                var referenced = match.Groups[1].Value;
                if (referenced == table)
                {
                    continue;
                }

                if (!scripts.ContainsKey(referenced))
                {
                    throw new InvalidOperationException($"{table}.sql references \"{referenced}\", which has no script in Database/Tables.");
                }

                Visit(referenced);
            }

            ordered.Add(table);
        }

        foreach (var table in scripts.Keys.Order())
        {
            Visit(table);
        }

        return ordered;
    }

    [GeneratedRegex("references \"(\\w+)\"", RegexOptions.IgnoreCase)]
    private static partial Regex References();
}
