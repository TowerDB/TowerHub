using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Serialization;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Tower.Server.Enums;
using Tower.Server.Models.Responses;
using Tower.Server.Utilities;

namespace Tower.Server.Tests;

public class SearchTests
{
    private static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web)
    {
        Converters = { new JsonStringEnumConverter(allowIntegerValues: false) },
    };

    private TowerApiFactory _factory = null!;

    [OneTimeSetUp]
    public async Task CreateFactoryAsync()
    {
        _factory = new TowerApiFactory();
        using IServiceScope scope = _factory.Services.CreateScope();
        TowerDbContext db = scope.ServiceProvider.GetRequiredService<TowerDbContext>();
        await db.Database.OpenConnectionAsync();
        await TestDatabase.SeedAsync(db);
    }

    [OneTimeTearDown]
    public async Task DisposeFactoryAsync()
    {
        await _factory.ResetAsync();
        _factory.Dispose();
    }

    [Test]
    public async Task Search_FindsAnEternal_ByNameIgnoringCase_WithItsItems()
    {
        using HttpClient client = _factory.CreateClient();
        GameDataResponse game = (await client.GetFromJsonAsync<GameDataResponse>("/api/system/gamedata", Json))!;
        List<SearchResult> results = (await client.GetFromJsonAsync<List<SearchResult>>("/api/system/search?q=RAVAH", Json))!;

        List<string> itemSlugs = game.Items.Where(item => item.EternalSlug == "ravah").Select(item => item.Slug).ToList();
        using (Assert.EnterMultipleScope())
        {
            Assert.That(itemSlugs, Is.Not.Empty);
            Assert.That(results.Single(result => result.Kind == SearchResultKind.Eternal).Slug, Is.EqualTo("ravah"));
            Assert.That(results.Where(result => result.Kind == SearchResultKind.Item).Select(result => result.Slug), Is.SupersetOf(itemSlugs));
        }
    }

    [Test]
    public async Task Search_MatchesNothing_ForLessThanTwoCharacters()
    {
        using HttpClient client = _factory.CreateClient();
        List<SearchResult>? results = await client.GetFromJsonAsync<List<SearchResult>>("/api/system/search?q=r", Json);

        Assert.That(results, Is.Empty);
    }
}
