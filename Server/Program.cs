using Microsoft.EntityFrameworkCore;
using Npgsql.NameTranslation;
using Tower.Server.Accessors;
using Tower.Server.Models;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddControllers();
// Learn more about configuring OpenAPI at https://aka.ms/aspnet/openapi
builder.Services.AddOpenApi();

// Database/ owns the schema; EF Core only maps onto it. EF's default names already match its PascalCase.
// Npgsql would snake_case enum names and values, so keep them as written.
var keepNames = new NpgsqlNullNameTranslator();
builder.Services.AddDbContext<TowerDbContext>((services, options) => options
    .UseNpgsql(
        services.GetRequiredService<IConfiguration>().GetConnectionString("Tower")
            ?? throw new InvalidOperationException("Connection string 'Tower' is not configured."),
        npgsql => npgsql
            .MapEnum<ItemSlot>("ItemSlot", nameTranslator: keepNames)
            .MapEnum<Unit>("Unit", nameTranslator: keepNames)));

builder.Services.AddHealthChecks()
    .AddDbContextCheck<TowerDbContext>();

var app = builder.Build();

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

app.UseHttpsRedirection();

app.UseAuthorization();

// In the container, wwwroot holds the built client. In development Vite serves it instead.
app.MapStaticAssets();
app.MapControllers();
app.MapHealthChecks("/api/health");

// Unknown /api routes return 404; any other route loads the client so React Router can handle it.
app.MapFallback("/api/{**path}", () => Results.NotFound());
app.MapFallbackToFile("index.html");

app.Run();
