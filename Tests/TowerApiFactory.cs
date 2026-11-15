using AspNet.Security.OAuth.Discord;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Diagnostics;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Tower.Server.Utilities;
using Tower.Server.Utilities.Cache;

namespace Tower.Server.Tests;

/// <summary>Runs the API in memory, pointed at the test database, with fake Arkheron, Steam news and Discord sign-in APIs and a clock tests can move.</summary>
public class TowerApiFactory : WebApplicationFactory<Program>
{
    /// <summary>Offline unless a test turns it on, so a cold game data cache never imports a build by surprise.</summary>
    public FakeArkheron Arkheron { get; } = new();
    /// <summary>Offline unless a test turns it on, so a request for the news never imports announcements by surprise.</summary>
    public FakeSteam Steam { get; } = new();
    public FakeDiscord Discord { get; } = new();
    public TestClock Clock { get; } = new();
    /// <summary>Set to run as one of several replicas that share this Redis. Without it the API runs alone, as most tests want.</summary>
    public string? Redis { get; init; }

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseSetting("ConnectionStrings:Tower", TestDatabase.ConnectionString);
        // High enough that tests writing or reading in a loop never trip them; RateLimitTests lowers them.
        builder.UseSetting("Discord:ClientId", "test-client-id");
        builder.UseSetting("Discord:ClientSecret", "test-client-secret");
        builder.UseSetting("RateLimit:Writes:Burst", "10000");
        builder.UseSetting("RateLimit:Reads:PerMinute", "100000");
        builder.UseSetting("RateLimit:Reads:SearchesPerMinute", "100000");
        // Last in line, so it beats the developer's user secrets: tests must never post to the real Discord channel,
        // or signal a real Redis.
        builder.ConfigureAppConfiguration((_, configuration) => configuration.AddInMemoryCollection(new Dictionary<string, string?>
        {
            ["Discord:CacheWebhook"] = "",
            ["ConnectionStrings:Redis"] = Redis ?? "",
        }));
        builder.ConfigureTestServices(services =>
        {
            services.AddHttpClient<ArkheronClient>().ConfigurePrimaryHttpMessageHandler(Arkheron.CreateHandler);
            services.AddHttpClient<SteamNewsClient>().ConfigurePrimaryHttpMessageHandler(Steam.CreateHandler);
            services.AddSingleton<TimeProvider>(Clock);
            // Each host builds its own EF Core internals, and every host uses EF at startup to load the cookie's keys, so a
            // run passes the twenty after which EF throws.
            services.ConfigureDbContext<TowerDbContext>(options => options.ConfigureWarnings(
                warnings => warnings.Ignore(CoreEventId.ManyServiceProvidersCreatedWarning)));
            // The sign-in swaps Discord's code for the account through this, so no test reaches Discord.
            services.Configure<DiscordAuthenticationOptions>(
                DiscordAuthenticationDefaults.AuthenticationScheme,
                options => options.BackchannelHttpHandler = Discord.CreateHandler());
        });
    }

    /// <summary>
    /// Deletes every row but TowerHub's own accounts, which the migrations add, takes the fake APIs offline and empties the
    /// cache, for tests that commit. Every other test rolls back.
    /// </summary>
    public async Task ResetAsync()
    {
        using IServiceScope scope = Services.CreateScope();
        TowerDbContext db = scope.ServiceProvider.GetRequiredService<TowerDbContext>();
        await db.Guides.ExecuteDeleteAsync();
        await db.Builds.ExecuteDeleteAsync();
        await db.NewsArticles.ExecuteDeleteAsync();
        await db.Users.Where(user => user.DiscordId > 2).ExecuteDeleteAsync();
        await db.AbilityStats.ExecuteDeleteAsync();
        await db.AbilityAttacks.ExecuteDeleteAsync();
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
        Steam.IsOnline = false;
        Steam.Announcements.Clear();
        Steam.Covers.Clear();
        Steam.EventsAreDown = false;
        Discord.Reset();
        Services.GetRequiredService<GameDataCache>().Invalidate();
        Services.GetRequiredService<SteamNewsCheck>().Invalidate();
        Services.GetRequiredService<ContentCache>().Invalidate();
        Services.GetRequiredService<SitemapCache>().Invalidate();
    }
}
