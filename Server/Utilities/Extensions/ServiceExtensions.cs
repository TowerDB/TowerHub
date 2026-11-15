using Tower.Server.Accessors;
using Tower.Server.Utilities.Cache;
using Tower.Server.Utilities.Pages;

namespace Tower.Server.Utilities.Extensions;

public static class ServiceExtensions
{
    /// <summary>Adds the accessors, importers, caches, Redis and the services that read them.</summary>
    public static IServiceCollection AddTowerServices(this IServiceCollection services)
    {
        services.AddScoped<HistoryAccessor>();
        services.AddScoped<BuildAccessor>();
        services.AddScoped<CommentAccessor>();
        services.AddScoped<EternalAccessor>();
        services.AddScoped<GuideAccessor>();
        services.AddScoped<ItemAccessor>();
        services.AddScoped<MechanicAccessor>();
        services.AddScoped<NewsAccessor>();
        services.AddScoped<RatingAccessor>();
        services.AddScoped<ReportAccessor>();
        services.AddScoped<SystemAccessor>();
        services.AddScoped<UserAccessor>();
        services.AddScoped<ShadowRealm>();
        services.AddScoped<ArkheronImporter>();
        services.AddScoped<SteamNewsImporter>();
        services.AddSingleton<RedisConnection>();
        services.AddSingleton<CacheSignals>();
        services.AddSingleton<RedisMonitor>();
        services.AddHostedService(provider => provider.GetRequiredService<RedisMonitor>());
        services.AddSingleton<GameDataCache>();
        services.AddSingleton<ContentCache>();
        services.AddSingleton<SteamNewsCheck>();
        services.AddSingleton<SitemapCache>();
        services.AddSingleton<ClientPageRenderer>();
        services.AddScoped<ClientPageResolver>();
        services.AddSingleton(TimeProvider.System);

        return services;
    }
}
