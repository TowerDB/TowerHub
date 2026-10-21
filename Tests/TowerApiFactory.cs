using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Tower.Server.Utilities;
using Tower.Server.Utilities.Cache;

namespace Tower.Server.Tests;

/// <summary>Runs the API in memory, pointed at the test database, with a fake Arkheron API and a clock tests can move.</summary>
public class TowerApiFactory : WebApplicationFactory<Program>
{
    /// <summary>Offline unless a test turns it on, so a cold game data cache never imports a build by surprise.</summary>
    public FakeArkheron Arkheron { get; } = new();
    public TestClock Clock { get; } = new();

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseSetting("ConnectionStrings:Tower", TestDatabase.ConnectionString);
        builder.ConfigureTestServices(services =>
        {
            services.AddHttpClient<ArkheronClient>().ConfigurePrimaryHttpMessageHandler(Arkheron.CreateHandler);
            services.AddSingleton<TimeProvider>(Clock);
        });
    }

    /// <summary>Deletes every row, takes the Arkheron API offline and empties the cache, for tests that commit. Every other test rolls back.</summary>
    public async Task ResetAsync()
    {
        using var scope = Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<TowerDbContext>();
        await db.AbilityStats.ExecuteDeleteAsync();
        await db.AbilityLevels.ExecuteDeleteAsync();
        await db.AbilityMechanics.ExecuteDeleteAsync();
        await db.ItemAbilities.ExecuteDeleteAsync();
        await db.ItemVersions.ExecuteDeleteAsync();
        await db.Items.ExecuteDeleteAsync();
        await db.AbilityVersions.ExecuteDeleteAsync();
        await db.Mechanics.ExecuteDeleteAsync();
        await db.Stats.ExecuteDeleteAsync();
        await db.EternalVersions.ExecuteDeleteAsync();
        await db.Eternals.ExecuteDeleteAsync();
        await db.Abilities.ExecuteDeleteAsync();
        await db.Patches.ExecuteDeleteAsync();
        Arkheron.IsOnline = false;
        Services.GetRequiredService<GameDataCache>().Invalidate();
    }
}
