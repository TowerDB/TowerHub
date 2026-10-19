using System.Text.Json.Serialization;
using Microsoft.EntityFrameworkCore;
using Npgsql.NameTranslation;
using Tower.Server.Accessors;
using Tower.Server.Enums;
using Tower.Server.Models;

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

// Vite names each file it builds into /assets after a hash of its contents, so those files never
// change and browsers can keep them for good. MapStaticAssets would have them check back instead.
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
app.MapFallbackToFile("index.html");

app.Run();
