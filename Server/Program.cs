using System.Text.Json.Serialization;
using Microsoft.AspNetCore.HttpOverrides;
using Microsoft.EntityFrameworkCore;
using Npgsql.NameTranslation;
using Tower.Server.Accessors;
using Tower.Server.Enums;
using Tower.Server.Utilities;
using Tower.Server.Utilities.Cache;
using Tower.Server.Utilities.Extensions;

WebApplicationBuilder builder = WebApplication.CreateBuilder(args);

builder.Services.AddControllers().AddJsonOptions(options => options.JsonSerializerOptions.Converters.Add(new JsonStringEnumConverter()));
builder.Services.AddOpenApi();

NpgsqlNullNameTranslator keepNames = new();
builder.Services.AddDbContext<TowerDbContext>((services, options) => options.UseNpgsql(
    services.GetRequiredService<IConfiguration>().GetConnectionString("Tower")
        ?? throw new InvalidOperationException("Connection string 'Tower' is not configured."),
    npgsql => npgsql.MapEnum<ItemSlot>("ItemSlot", nameTranslator: keepNames)
        .MapEnum<Unit>("Unit", nameTranslator: keepNames)
        .MapEnum<Role>("Role", nameTranslator: keepNames)
        .MapEnum<NewsCategory>("NewsCategory", nameTranslator: keepNames)
        .MapEnum<GuideCategory>("GuideCategory", nameTranslator: keepNames)
        .MapEnum<Tag>("Tag", nameTranslator: keepNames)));

builder.Services.AddScoped<HistoryAccessor>();
builder.Services.AddScoped<BuildAccessor>();
builder.Services.AddScoped<CommentAccessor>();
builder.Services.AddScoped<EternalAccessor>();
builder.Services.AddScoped<GuideAccessor>();
builder.Services.AddScoped<ItemAccessor>();
builder.Services.AddScoped<MechanicAccessor>();
builder.Services.AddScoped<NewsAccessor>();
builder.Services.AddScoped<RatingAccessor>();
builder.Services.AddScoped<ReportAccessor>();
builder.Services.AddScoped<SystemAccessor>();
builder.Services.AddScoped<UserAccessor>();
builder.Services.AddScoped<ArkheronImporter>();
builder.Services.AddScoped<SteamNewsImporter>();
builder.Services.AddSingleton<GameDataCache>();
builder.Services.AddSingleton<NewsCache>();
builder.Services.AddSingleton<BuildCache>();
builder.Services.AddSingleton<GuideCache>();
builder.Services.AddSingleton(TimeProvider.System);
builder.Services.AddHttpClient<ArkheronClient>((services, client) =>
{
    client.BaseAddress = new Uri(services.GetRequiredService<IConfiguration>()["Arkheron:BaseUrl"]
        ?? throw new InvalidOperationException("Arkheron:BaseUrl is not configured."));
    // The request that finds the game data cache cold waits for the check, so a slow API can't hold it for long.
    client.Timeout = TimeSpan.FromSeconds(10);
});
builder.Services.AddHttpClient<SteamNewsClient>(client =>
{
    client.BaseAddress = new Uri("https://api.steampowered.com/");
    client.Timeout = TimeSpan.FromSeconds(10);
});

builder.Services.AddHttpClient<DiscordClient>(client => client.Timeout = TimeSpan.FromSeconds(10));

builder.Services.AddHealthChecks().AddDbContextCheck<TowerDbContext>();

builder.Services.AddTowerAuthentication(builder.Configuration);
builder.Services.AddRateLimiting(builder.Configuration);

WebApplication app = builder.Build();

// Railway ends HTTPS at its proxy and forwards plain HTTP. Taking the scheme and host from X-Forwarded-Proto and
// X-Forwarded-Host makes Steam send people back to the public address over HTTPS and marks the sign-in cookie Secure.
// Only Railway's proxy can reach the app, and its address isn't fixed, so any sender is trusted. That makes the
// forwarded host untrusted input, so host filtering runs again after it and rejects any host not in AllowedHosts.
// X-Forwarded-For gives the rate limiter the caller's address. Only the last entry is used (ForwardLimit is 1),
// which the proxy added, so a caller can't pick their own address by sending the header.
ForwardedHeadersOptions forwardedHeaders = new()
{
    ForwardedHeaders = ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto | ForwardedHeaders.XForwardedHost,
};
forwardedHeaders.KnownIPNetworks.Clear();
forwardedHeaders.KnownProxies.Clear();
app.UseForwardedHeaders(forwardedHeaders);
app.UseHostFiltering();

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}
else
{
    app.UseHttpsRedirection();
}

app.UseAuthentication();
// Before authorization, so signed-out writes that get a 401 still count.
app.UseRateLimiter();
app.UseAuthorization();

// Vite names each file it builds into /assets after a hash of its contents, so changed art gets a new
// URL and browsers can keep each file for a year without checking back. MapStaticAssets would have them check back.
app.Use(async (context, next) =>
{
    if (context.Request.Path.StartsWithSegments("/assets"))
    {
        context.Response.OnStarting(() =>
        {
            if (context.Response.StatusCode is StatusCodes.Status200OK or StatusCodes.Status304NotModified)
            {
                context.Response.Headers.CacheControl = "public, max-age=31536000, immutable";
            }

            return Task.CompletedTask;
        });
    }

    await next();
});

app.MapStaticAssets();
app.MapControllers();
app.MapHealthChecks("/api/health");

app.MapFallback("/api/{**path}", () => Results.NotFound());
app.MapFallback("/assets/{**path}", () => Results.NotFound());
// Browsers check index.html on every visit, so after a deploy they ask for its new /assets files
// rather than old ones the deploy removed.
app.MapFallbackToFile("index.html", new StaticFileOptions
{
    OnPrepareResponse = file => file.Context.Response.Headers.CacheControl = "no-cache",
});

app.Run();
