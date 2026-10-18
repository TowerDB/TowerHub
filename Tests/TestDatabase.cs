using Testcontainers.PostgreSql;
using Tower.Database;

namespace Tower.Server.Tests;

/// <summary>One throwaway Postgres container per test run, with all Database scripts applied.</summary>
[SetUpFixture]
public class TestDatabase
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

        var upgrade = DatabaseMigrator.Upgrade(ConnectionString);
        Assert.That(upgrade.Successful, Is.True, () => $"Database scripts failed: {upgrade.Error}");
    }

    [OneTimeTearDown]
    public async Task StopAsync()
    {
        if (_container is not null)
        {
            await _container.DisposeAsync();
        }
    }
}
