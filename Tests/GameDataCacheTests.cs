using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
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

        var game = await _cache.GetAsync(CancellationToken.None);

        using (Assert.EnterMultipleScope())
        {
            Assert.That(game.Eternals, Has.Count.EqualTo(12));
            Assert.That(game.Items, Has.Count.EqualTo(85));
            Assert.That(game.Mechanics, Is.Not.Empty);
            Assert.That(await PatchesAsync(), Is.EqualTo(new[] { "0.23.0" }));
        }
    }

    [Test]
    public async Task Get_ServesTheDatabase_WhenTheArkheronApiIsDown()
    {
        var requests = _factory.Arkheron.Requests;

        var game = await _cache.GetAsync(CancellationToken.None);

        using (Assert.EnterMultipleScope())
        {
            Assert.That(_factory.Arkheron.Requests, Is.EqualTo(requests + 1));
            Assert.That(game.Eternals, Is.Empty);
        }
    }

    [Test]
    public async Task Get_ChecksTheArkheronApiAgain_OnlyOnceTheCacheIsFourHoursOld()
    {
        var first = await _cache.GetAsync(CancellationToken.None);
        var requests = _factory.Arkheron.Requests;
        _factory.Arkheron.IsOnline = true;

        _factory.Clock.Advance(TimeSpan.FromHours(4) - TimeSpan.FromMinutes(1));
        var warm = await _cache.GetAsync(CancellationToken.None);
        var requestsWhileWarm = _factory.Arkheron.Requests - requests;
        _factory.Clock.Advance(TimeSpan.FromMinutes(1));
        var cold = await _cache.GetAsync(CancellationToken.None);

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
        var first = await _cache.GetAsync(CancellationToken.None);
        var requests = _factory.Arkheron.Requests;

        _factory.Clock.Advance(TimeSpan.FromHours(4));
        var second = await _cache.GetAsync(CancellationToken.None);

        using (Assert.EnterMultipleScope())
        {
            Assert.That(second, Is.SameAs(first));
            // Only index.json, since its version is already a patch.
            Assert.That(_factory.Arkheron.Requests, Is.EqualTo(requests + 1));
            Assert.That(await PatchesAsync(), Is.EqualTo(new[] { "0.23.0" }));
        }
    }

    [Test]
    public async Task Get_ChecksOnce_ForRequestsThatArriveTogether()
    {
        _factory.Arkheron.IsOnline = true;
        var requests = _factory.Arkheron.Requests;

        var games = await Task.WhenAll(Enumerable.Range(0, 10).Select(_ => _cache.GetAsync(CancellationToken.None)));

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
        using var scope = _factory.Services.CreateScope();
        return await scope.ServiceProvider.GetRequiredService<TowerDbContext>().Patches.Select(patch => patch.Version).ToListAsync();
    }
}
