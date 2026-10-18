using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;

namespace Tower.Server.Tests;

/// <summary>Runs the API in memory, pointed at the test database.</summary>
public class TowerApiFactory : WebApplicationFactory<Program>
{
    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseSetting("ConnectionStrings:Tower", TestDatabase.ConnectionString);
    }
}
