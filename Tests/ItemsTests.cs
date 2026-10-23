using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Serialization;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Tower.Server.Enums;
using Tower.Server.Models.Responses;
using Tower.Server.Utilities;

namespace Tower.Server.Tests;

public class ItemsTests
{
    // Reads enums by name, as the API sends them, and refuses numbers so a change back would fail the tests.
    private static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web)
    {
        Converters = { new JsonStringEnumConverter(allowIntegerValues: false) },
    };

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
    public async Task GetChangelog_DerivesAnItemsHistoryFromTheSeed()
    {
        using (IServiceScope scope = _factory.Services.CreateScope())
        {
            TowerDbContext db = scope.ServiceProvider.GetRequiredService<TowerDbContext>();
            await db.Database.OpenConnectionAsync();
            await TestDatabase.SeedAsync(db);
        }

        using HttpClient client = _factory.CreateClient();
        List<ChangelogPatch> changelog = (await client.GetFromJsonAsync<List<ChangelogPatch>>("/api/items/ringblade/changelog", Json))!;

        ChangelogPatch patch = changelog.Single(candidate => candidate.Version == "0.21.0");
        Assert.That(patch.Subjects.Single(), Is.EqualTo(new ChangelogSubject(
            ChangelogSubjectKind.Item,
            "ringblade",
            "Ringblade",
            false,
            [new Change(ChangeProperty.Damage, ChangeKind.Changed, "Take Flight", null, null, [new ChangeValue(null, "24", "26", null)])])).UsingPropertiesComparer());
    }

    [Test]
    public async Task GetGameData_LeavesOutItemsThatAreOutOfTheGame()
    {
        using (IServiceScope scope = _factory.Services.CreateScope())
        {
            TowerDbContext db = scope.ServiceProvider.GetRequiredService<TowerDbContext>();
            await db.Database.OpenConnectionAsync();
            await TestDatabase.SeedAsync(db);
            await db.ItemVersions.Where(version => version.Name == "Ringblade").ExecuteUpdateAsync(set => set.SetProperty(version => version.IsActive, false));
        }

        using HttpClient client = _factory.CreateClient();
        GameDataResponse? game = await client.GetFromJsonAsync<GameDataResponse>("/api/system/gamedata", Json);

        using (Assert.EnterMultipleScope())
        {
            Assert.That(game!.Items.Select(item => item.Slug), Does.Not.Contain("ringblade"));
            Assert.That(game.Items.Select(item => item.Slug), Does.Contain("talonflight-crossbow"));
        }
    }

    [Test]
    public async Task GetChangelog_ReturnsNotFound_ForAnUnknownSlug()
    {
        using HttpClient client = _factory.CreateClient();
        HttpResponseMessage response = await client.GetAsync("/api/items/nothing/changelog");

        Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.NotFound));
    }
}
