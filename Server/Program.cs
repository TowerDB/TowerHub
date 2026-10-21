using System.Text.Json.Serialization;
using Microsoft.EntityFrameworkCore;
using Npgsql.NameTranslation;
using Tower.Server.Accessors;
using Tower.Server.Enums;
using Tower.Server.Utilities;
using Tower.Server.Utilities.Cache;

WebApplicationBuilder builder = WebApplication.CreateBuilder(args);

builder.Services.AddControllers().AddJsonOptions(options => options.JsonSerializerOptions.Converters.Add(new JsonStringEnumConverter()));
builder.Services.AddOpenApi();

NpgsqlNullNameTranslator keepNames = new();
builder.Services.AddDbContext<TowerDbContext>((services, options) => options.UseNpgsql(
    services.GetRequiredService<IConfiguration>().GetConnectionString("Tower")
        ?? throw new InvalidOperationException("Connection string 'Tower' is not configured."),
    npgsql => npgsql
        .MapEnum<ItemSlot>("ItemSlot", nameTranslator: keepNames)
        .MapEnum<Unit>("Unit", nameTranslator: keepNames)));

builder.Services.AddScoped<EternalAccessor>();
builder.Services.AddScoped<ItemAccessor>();
builder.Services.AddScoped<MechanicAccessor>();
builder.Services.AddScoped<ArkheronImporter>();
builder.Services.AddSingleton<GameDataCache>();
builder.Services.AddSingleton(TimeProvider.System);
builder.Services.AddHttpClient<ArkheronClient>((services, client) =>
{
    client.BaseAddress = new Uri(services.GetRequiredService<IConfiguration>()["Arkheron:BaseUrl"]
        ?? throw new InvalidOperationException("Arkheron:BaseUrl is not configured."));
    // The request that finds the game data cache cold waits for the check, so a slow API can't hold it for long.
    client.Timeout = TimeSpan.FromSeconds(10);
});

builder.Services.AddHealthChecks().AddDbContextCheck<TowerDbContext>();

WebApplication app = builder.Build();

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}
else
{
    app.UseHttpsRedirection();
}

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
