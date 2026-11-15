using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Testcontainers.Redis;
using Tower.Server.Accessors;
using Tower.Server.Enums;
using Tower.Server.Models.Builds;
using Tower.Server.Models.Entities;
using Tower.Server.Models.Guides;
using Tower.Server.Models.Requests;
using Tower.Server.Models.Responses;
using Tower.Server.Utilities;
using Tower.Server.Utilities.Cache;

namespace Tower.Server.Tests;

/// <summary>Two copies of the API on one database and one Redis, as two replicas run in production.</summary>
public class ReplicaTests
{
    private static readonly DateTimeOffset Morning = new(2026, 10, 1, 9, 0, 0, TimeSpan.Zero);

    private RedisContainer _redis = null!;
    private TowerApiFactory _first = null!;
    private TowerApiFactory _second = null!;

    [OneTimeSetUp]
    public async Task StartReplicasAsync()
    {
        _redis = new RedisBuilder("redis:8-alpine").Build();
        await _redis.StartAsync();
        _first = new TowerApiFactory { Redis = _redis.GetConnectionString() };
        _second = new TowerApiFactory { Redis = _redis.GetConnectionString() };
        // A signal sent before a replica is listening is lost, as in production, where its caches are still empty then.
        Assert.That(await _first.Services.GetRequiredService<CacheSignals>().EnsureListeningAsync(), Is.True);
        Assert.That(await _second.Services.GetRequiredService<CacheSignals>().EnsureListeningAsync(), Is.True);
    }

    [OneTimeTearDown]
    public async Task StopReplicasAsync()
    {
        _first.Dispose();
        _second.Dispose();
        await _redis.DisposeAsync();
    }

    // The replicas commit, like the API's own requests.
    [TearDown]
    public async Task ResetAsync()
    {
        await _first.ResetAsync();
        await _second.ResetAsync();
    }

    [Test]
    public async Task AGuideEditedOnOneReplica_IsReadEditedOnTheOther()
    {
        User author = await AddUserAsync("Ravah");
        await AddGuideAsync(author, "Ravah tips");
        string? cached = (await GetGuideAsync(_second, "ravah-tips"))?.Title;

        await WithAsync<GuideAccessor>(_first, guides => guides.UpdateAsync("ravah-tips", new GuideContents("Ravah tricks", "In short.", "Body", null), CancellationToken.None));

        using (Assert.EnterMultipleScope())
        {
            Assert.That(cached, Is.EqualTo("Ravah tips"));
            Assert.That(await EventuallyAsync(async () => (await GetGuideAsync(_second, "ravah-tips"))?.Title == "Ravah tricks"), Is.True);
        }
    }

    [Test]
    public async Task AGuideDeletedOnOneReplica_IsGoneFromTheOther()
    {
        User author = await AddUserAsync("Ravah");
        await AddGuideAsync(author, "Ravah tips");
        GuideDetails? cached = await GetGuideAsync(_second, "ravah-tips");

        await WithAsync<GuideAccessor>(_first, guides => guides.DeleteAsync("ravah-tips", CancellationToken.None));

        using (Assert.EnterMultipleScope())
        {
            Assert.That(cached, Is.Not.Null);
            Assert.That(await EventuallyAsync(async () => await GetGuideAsync(_second, "ravah-tips") is null), Is.True);
        }
    }

    [Test]
    public async Task ABanOnOneReplica_TakesOnlyTheUsersGuidesFromTheOther()
    {
        User author = await AddUserAsync("Ravah");
        User other = await AddUserAsync("Vaton");
        await AddGuideAsync(author, "Ravah tips");
        await AddGuideAsync(other, "Vaton tips");
        await AddArticleAsync("Season two");
        GuideDetails? cached = await GetGuideAsync(_second, "ravah-tips");
        await GetGuideAsync(_second, "vaton-tips");
        await GetArticleAsync(_second, "season-two");
        ContentCache cache = _second.Services.GetRequiredService<ContentCache>();

        await WithAsync<UserAccessor>(_first, users => users.BanAsync(author.Id, new BanRequest(false, true), CancellationToken.None));

        using (Assert.EnterMultipleScope())
        {
            Assert.That(cached, Is.Not.Null);
            Assert.That(await EventuallyAsync(async () => await GetGuideAsync(_second, "ravah-tips") is null), Is.True);
            Assert.That(cache.Guides.Get("vaton-tips"), Is.Not.Null);
            Assert.That(cache.Articles.Get("season-two"), Is.Not.Null);
        }
    }

    // A subscription can stop delivering with the connection still up. Each replica hears its own heartbeat to notice.
    [Test]
    public async Task AReplicaThatStopsHearing_SubscribesAgain_AndHearsTheOthersEdits()
    {
        User author = await AddUserAsync("Ravah");
        await AddGuideAsync(author, "Ravah tips");
        CacheSignals signals = _first.Services.GetRequiredService<CacheSignals>();
        RedisMonitor monitor = _first.Services.GetRequiredService<RedisMonitor>();
        await GetGuideAsync(_first, "ravah-tips");
        // Not a disconnect, so nothing tells the replica: it only stops hearing.
        await _first.Services.GetRequiredService<RedisConnection>().Multiplexer!.GetSubscriber().UnsubscribeAllAsync();

        await WithAsync<GuideAccessor>(_second, guides => guides.UpdateAsync("ravah-tips", new GuideContents("Ravah tricks", "In short.", "Body", null), CancellationToken.None));
        await Task.Delay(TimeSpan.FromMilliseconds(300));
        string? whileDeaf = (await GetGuideAsync(_first, "ravah-tips"))?.Title;
        bool deafBefore = signals.IsDeaf;
        _first.Clock.Advance(CacheSignals.Silence + TimeSpan.FromSeconds(1));
        bool deafAfterSilence = signals.IsDeaf;
        await monitor.TickAsync();

        await WithAsync<GuideAccessor>(_second, guides => guides.UpdateAsync("ravah-tips", new GuideContents("Ravah tactics", "In short.", "Body", null), CancellationToken.None));

        using (Assert.EnterMultipleScope())
        {
            Assert.That(whileDeaf, Is.EqualTo("Ravah tips"));
            Assert.That(deafBefore, Is.False);
            Assert.That(deafAfterSilence, Is.True);
            Assert.That(signals.IsDeaf, Is.False);
            Assert.That(await EventuallyAsync(async () => (await GetGuideAsync(_first, "ravah-tips"))?.Title == "Ravah tactics"), Is.True);
        }
    }

    // The cache alone, as a build needs the whole game seeded to be read through the API.
    [Test]
    public async Task ABuildDroppedOnOneReplica_IsDroppedOnTheOther()
    {
        ContentCache first = _first.Services.GetRequiredService<ContentCache>();
        ContentCache second = _second.Services.GetRequiredService<ContentCache>();
        second.Builds.Set(7, new BuildRow(7, "shadow-hunter", 1, "Ravah", Role.Creator, "Shadow Hunter", "Summary", 1, [], new BuildItems(1, 2, 3, 4, 5, 6), Morning, null));
        second.Builds.Set(8, new BuildRow(8, "other", 1, "Ravah", Role.Creator, "Other", "Summary", 1, [], new BuildItems(1, 2, 3, 4, 5, 6), Morning, null));

        first.RemoveBuild(7);

        using (Assert.EnterMultipleScope())
        {
            Assert.That(await EventuallyAsync(() => Task.FromResult(second.Builds.Get(7) is null)), Is.True);
            Assert.That(second.Builds.Get(8), Is.Not.Null);
        }
    }

    [Test]
    public async Task ANewsArticleEditedOnOneReplica_IsReadEditedOnTheOther()
    {
        int id = await AddArticleAsync("Season two");
        string? cached = (await GetArticleAsync(_second, "season-two"))?.Title;

        await WithAsync<NewsAccessor>(_first, news => news.UpdateAsync(id, new ArticleRequest { Title = "Season three", Summary = "In short.", Body = "Body" }, CancellationToken.None));

        using (Assert.EnterMultipleScope())
        {
            Assert.That(cached, Is.EqualTo("Season two"));
            Assert.That(await EventuallyAsync(async () => (await GetArticleAsync(_second, "season-two"))?.Title == "Season three"), Is.True);
        }
    }

    [Test]
    public async Task ABuildImportedOnOneReplica_IsServedByTheOther_WithoutItsOwnCheck()
    {
        GameDataCache first = _first.Services.GetRequiredService<GameDataCache>();
        GameDataCache second = _second.Services.GetRequiredService<GameDataCache>();
        GameData before = await second.GetAsync(CancellationToken.None);
        int requests = _second.Arkheron.Requests;
        _first.Arkheron.IsOnline = true;

        await first.GetAsync(CancellationToken.None);

        using (Assert.EnterMultipleScope())
        {
            Assert.That(before.Eternals, Is.Empty);
            Assert.That(await EventuallyAsync(async () => (await second.GetAsync(CancellationToken.None)).Eternals.Count == 12), Is.True);
            Assert.That(_second.Arkheron.Requests, Is.EqualTo(requests));
        }
    }

    [Test]
    public async Task ReplicasThatFindANewBuildTogether_ImportItOnce()
    {
        _first.Arkheron.IsOnline = true;
        _second.Arkheron.IsOnline = true;

        GameData[] games = await Task.WhenAll(
            _first.Services.GetRequiredService<GameDataCache>().GetAsync(CancellationToken.None),
            _second.Services.GetRequiredService<GameDataCache>().GetAsync(CancellationToken.None));

        using IServiceScope scope = _first.Services.CreateScope();
        TowerDbContext db = scope.ServiceProvider.GetRequiredService<TowerDbContext>();
        using (Assert.EnterMultipleScope())
        {
            Assert.That(games.Select(game => game.Eternals.Count), Is.All.EqualTo(12));
            Assert.That(await db.Patches.Select(patch => patch.Version).ToListAsync(), Is.EqualTo(new[] { "0.23.0" }));
            Assert.That(await db.Eternals.CountAsync(), Is.EqualTo(12));
        }
    }

    /// <summary>A signal takes a moment to cross Redis, so this asks until it's true, for five seconds at most.</summary>
    private static async Task<bool> EventuallyAsync(Func<Task<bool>> isTrue)
    {
        for (int attempt = 0; attempt < 100; attempt++)
        {
            if (await isTrue())
            {
                return true;
            }

            await Task.Delay(TimeSpan.FromMilliseconds(50));
        }

        return false;
    }

    private static async Task WithAsync<TService>(TowerApiFactory replica, Func<TService, Task> act)
        where TService : notnull
    {
        using IServiceScope scope = replica.Services.CreateScope();
        await act(scope.ServiceProvider.GetRequiredService<TService>());
    }

    private static async Task<GuideDetails?> GetGuideAsync(TowerApiFactory replica, string slug)
    {
        using IServiceScope scope = replica.Services.CreateScope();
        return await scope.ServiceProvider.GetRequiredService<GuideAccessor>().GetAsync(slug, null, CancellationToken.None);
    }

    private static async Task<NewsArticleDetails?> GetArticleAsync(TowerApiFactory replica, string slug)
    {
        using IServiceScope scope = replica.Services.CreateScope();
        return await scope.ServiceProvider.GetRequiredService<NewsAccessor>().GetAsync(slug, null, CancellationToken.None);
    }

    private async Task<User> AddUserAsync(string username)
    {
        using IServiceScope scope = _first.Services.CreateScope();
        TowerDbContext db = scope.ServiceProvider.GetRequiredService<TowerDbContext>();
        User user = new User { DiscordId = 76561198000000001 + await db.Users.CountAsync(), Username = username, UserRole = Role.Creator };
        db.Users.Add(user);
        await db.SaveChangesAsync();
        return user;
    }

    private async Task AddGuideAsync(User author, string title)
    {
        using IServiceScope scope = _first.Services.CreateScope();
        TowerDbContext db = scope.ServiceProvider.GetRequiredService<TowerDbContext>();
        db.Guides.Add(new Guide
        {
            Slug = title.ToLowerInvariant().Replace(' ', '-'),
            AuthorId = author.Id,
            Title = title,
            Summary = "In short.",
            Body = "Body",
            Category = GuideCategory.Community,
            IsPublished = true,
            PublishedAt = Morning,
        });
        await db.SaveChangesAsync();
    }

    private async Task<int> AddArticleAsync(string title)
    {
        using IServiceScope scope = _first.Services.CreateScope();
        TowerDbContext db = scope.ServiceProvider.GetRequiredService<TowerDbContext>();
        NewsArticle article = new NewsArticle
        {
            Slug = title.ToLowerInvariant().Replace(' ', '-'),
            Category = NewsCategory.Announcement,
            AuthorId = await db.Users.Where(user => user.Username == NewsAccessor.TowerHubOfficial).Select(user => user.Id).SingleAsync(),
            Title = title,
            Summary = "In short.",
            Body = "Body",
            PublishedAt = Morning,
        };
        db.NewsArticles.Add(article);
        await db.SaveChangesAsync();
        return article.Id;
    }
}
