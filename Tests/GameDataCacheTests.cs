using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Tower.Server.Models.Responses;
using Tower.Server.Utilities;
using Tower.Server.Utilities.Cache;

namespace Tower.Server.Tests;

public class GameDataCacheTests
{
    private TowerApiFactory _factory = null!;
    private GameDataCache _cache = null!;

    [OneTimeSetUp]
    public void CreateFactory()
    {
        _factory = new TowerApiFactory();
        _cache = _factory.Services.GetRequiredService<GameDataCache>();
    }

    [OneTimeTearDown]
    public void DisposeFactory()
    {
        _factory.Dispose();
    }

    // An import commits, like the API's own requests.
    [TearDown]
    public async Task ResetAsync()
    {
        await _factory.ResetAsync();
    }

    [Test]
    public async Task Get_ImportsANewBuild_WhenTheCacheIsCold()
    {
        _factory.Arkheron.IsOnline = true;

        GameData game = await _cache.GetAsync(CancellationToken.None);

        using (Assert.EnterMultipleScope())
        {
            Assert.That(game.Eternals, Has.Count.EqualTo(12));
            // A new build's items start out of the game.
            Assert.That(game.Items, Is.Empty);
            Assert.That(await PatchesAsync(), Is.EqualTo(new[] { "0.23.0" }));
        }
    }

    [Test]
    public async Task Get_ServesTheDatabase_WhenTheArkheronApiIsDown()
    {
        int requests = _factory.Arkheron.Requests;

        GameData game = await _cache.GetAsync(CancellationToken.None);

        using (Assert.EnterMultipleScope())
        {
            Assert.That(_factory.Arkheron.Requests, Is.EqualTo(requests + 1));
            Assert.That(game.Eternals, Is.Empty);
        }
    }

    [Test]
    public async Task Get_ChecksTheArkheronApiAgain_OnlyOnceTheCacheIsFourHoursOld()
    {
        GameData first = await _cache.GetAsync(CancellationToken.None);
        int requests = _factory.Arkheron.Requests;
        _factory.Arkheron.IsOnline = true;

        _factory.Clock.Advance(TimeSpan.FromHours(4) - TimeSpan.FromMinutes(1));
        GameData warm = await _cache.GetAsync(CancellationToken.None);
        int requestsWhileWarm = _factory.Arkheron.Requests - requests;
        _factory.Clock.Advance(TimeSpan.FromMinutes(1));
        GameData cold = await _cache.GetAsync(CancellationToken.None);

        using (Assert.EnterMultipleScope())
        {
            Assert.That(warm, Is.SameAs(first));
            Assert.That(requestsWhileWarm, Is.Zero);
            Assert.That(cold.Eternals, Has.Count.EqualTo(12));
        }
    }

    [Test]
    public async Task Get_KeepsTheCachedData_WhenTheBuildIsAlreadyImported()
    {
        _factory.Arkheron.IsOnline = true;
        GameData first = await _cache.GetAsync(CancellationToken.None);
        int requests = _factory.Arkheron.Requests;

        _factory.Clock.Advance(TimeSpan.FromHours(4));
        GameData second = await _cache.GetAsync(CancellationToken.None);

        using (Assert.EnterMultipleScope())
        {
            Assert.That(second, Is.SameAs(first));
            // Only index.json, since its version is already a patch.
            Assert.That(_factory.Arkheron.Requests, Is.EqualTo(requests + 1));
            Assert.That(await PatchesAsync(), Is.EqualTo(new[] { "0.23.0" }));
        }
    }

    // With no Redis to tell it, a replica still finds the patch another imported, at its own next check.
    [Test]
    public async Task Get_ReloadsTheData_WhenAnotherReplicaImportedTheBuild()
    {
        GameData before = await _cache.GetAsync(CancellationToken.None);
        using TowerApiFactory other = new TowerApiFactory();
        other.Arkheron.IsOnline = true;
        await other.Services.GetRequiredService<GameDataCache>().GetAsync(CancellationToken.None);
        _factory.Arkheron.IsOnline = true;

        _factory.Clock.Advance(TimeSpan.FromHours(4));
        GameData after = await _cache.GetAsync(CancellationToken.None);

        using (Assert.EnterMultipleScope())
        {
            Assert.That(before.Eternals, Is.Empty);
            Assert.That(after.Eternals, Has.Count.EqualTo(12));
            Assert.That(await PatchesAsync(), Is.EqualTo(new[] { "0.23.0" }));
        }
    }

    [Test]
    public async Task Get_ChecksOnce_ForRequestsThatArriveTogether()
    {
        _factory.Arkheron.IsOnline = true;
        int requests = _factory.Arkheron.Requests;

        GameData[] games = await Task.WhenAll(Enumerable.Range(0, 10).Select(_ => _cache.GetAsync(CancellationToken.None)));

        using (Assert.EnterMultipleScope())
        {
            Assert.That(games, Is.All.SameAs(games[0]));
            // index.json, then en-US.json for the new build.
            Assert.That(_factory.Arkheron.Requests, Is.EqualTo(requests + 2));
            Assert.That(await PatchesAsync(), Is.EqualTo(new[] { "0.23.0" }));
        }
    }

    private async Task<List<string>> PatchesAsync()
    {
        using IServiceScope scope = _factory.Services.CreateScope();
        return await scope.ServiceProvider.GetRequiredService<TowerDbContext>().Patches.Select(patch => patch.Version).ToListAsync();
    }
}
