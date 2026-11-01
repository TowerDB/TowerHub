using System.Net;
using System.Net.Http.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Tower.Server.Models.Entities;
using Tower.Server.Models.Responses;
using Tower.Server.Utilities;
using Tower.Server.Utilities.Cache;

namespace Tower.Server.Tests;

public class MechanicsTests
{
    private TowerApiFactory _factory = null!;

    [OneTimeSetUp]
    public void CreateFactory()
    {
        _factory = new TowerApiFactory();
    }

    [OneTimeTearDown]
    public void DisposeFactory()
    {
        _factory.Dispose();
    }

    // The API reads through its own connection, so these tests commit their rows.
    [TearDown]
    public async Task ResetAsync()
    {
        await _factory.ResetAsync();
    }

    [Test]
    public async Task GetAll_ReturnsEveryGlossaryTerm_OrderedByName_EvenOnesNoAbilityHas()
    {
        await AddTermsAsync();

        using HttpClient client = _factory.CreateClient();
        List<MechanicDetails>? terms = await client.GetFromJsonAsync<List<MechanicDetails>>("/api/mechanics");

        Assert.That(terms, Is.EqualTo(new[]
        {
            new MechanicDetails("AoE", "Area of Effect."),
            new MechanicDetails("Beacons", "A special area to ascend to the next floor."),
            new MechanicDetails("Stun", "Can't act."),
        }));
    }

    [Test]
    public async Task GetAll_KeepsServingTheCachedTerms_UntilTheCacheIsCleared()
    {
        await AddTermsAsync();
        using HttpClient client = _factory.CreateClient();
        await client.GetFromJsonAsync<List<MechanicDetails>>("/api/mechanics");

        using (IServiceScope scope = _factory.Services.CreateScope())
        {
            TowerDbContext db = scope.ServiceProvider.GetRequiredService<TowerDbContext>();
            await db.Mechanics.Where(mechanic => mechanic.Name == "Stun").ExecuteUpdateAsync(set => set.SetProperty(mechanic => mechanic.Definition, "Changed."));
        }

        List<MechanicDetails>? cached = await client.GetFromJsonAsync<List<MechanicDetails>>("/api/mechanics");
        _factory.Services.GetRequiredService<GameDataCache>().Invalidate();
        List<MechanicDetails>? reloaded = await client.GetFromJsonAsync<List<MechanicDetails>>("/api/mechanics");

        using (Assert.EnterMultipleScope())
        {
            Assert.That(cached!.Single(term => term.Name == "Stun").Definition, Is.EqualTo("Can't act."));
            Assert.That(reloaded!.Single(term => term.Name == "Stun").Definition, Is.EqualTo("Changed."));
        }
    }

    [Test]
    public async Task Get_ReturnsTheTerm_WhoseNameMakesTheSlug()
    {
        await AddTermsAsync();

        using HttpClient client = _factory.CreateClient();
        MechanicDetails? term = await client.GetFromJsonAsync<MechanicDetails>("/api/mechanics/aoe");

        Assert.That(term, Is.EqualTo(new MechanicDetails("AoE", "Area of Effect.")));
    }

    [Test]
    public async Task Get_Returns404_ForASlugNoTermMakes()
    {
        await AddTermsAsync();

        using HttpClient client = _factory.CreateClient();
        HttpResponseMessage response = await client.GetAsync("/api/mechanics/no-such-term");

        Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.NotFound));
    }

    // Saved out of order, so the test also checks the API's ordering.
    private async Task AddTermsAsync()
    {
        using IServiceScope scope = _factory.Services.CreateScope();
        TowerDbContext db = scope.ServiceProvider.GetRequiredService<TowerDbContext>();
        db.Mechanics.AddRange(
            new Mechanic { Name = "Stun", Definition = "Can't act." },
            new Mechanic { Name = "AoE", Definition = "Area of Effect." },
            new Mechanic { Name = "Beacons", Definition = "A special area to ascend to the next floor." });
        await db.SaveChangesAsync();
    }
}
