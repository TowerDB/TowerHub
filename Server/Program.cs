using Microsoft.EntityFrameworkCore;
using Tower.Server.Accessors;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddControllers();
// Learn more about configuring OpenAPI at https://aka.ms/aspnet/openapi
builder.Services.AddOpenApi();

// Database/ owns the schema; EF Core only maps onto it.
builder.Services.AddDbContext<TowerDbContext>((services, options) => options
    .UseNpgsql(services.GetRequiredService<IConfiguration>().GetConnectionString("Tower")
        ?? throw new InvalidOperationException("Connection string 'Tower' is not configured."))
    .UseSnakeCaseNamingConvention());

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
