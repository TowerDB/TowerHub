using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage;
using Microsoft.Extensions.DependencyInjection;
using Tower.Server.Accessors;
using Tower.Server.Enums;
using Tower.Server.Models.Entities;
using Tower.Server.Models.Responses;
using Tower.Server.Utilities;
using Tower.Server.Utilities.Auth;

namespace Tower.Server.Tests;

public class UserAccessorTests
{
    private TowerApiFactory _factory = null!;
    private IServiceScope _scope = null!;
    private TowerDbContext _db = null!;
    private UserAccessor _users = null!;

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

    // Each test runs in a transaction that's never committed, so no test sees another's rows.
    [SetUp]
    public async Task BeginTransactionAsync()
    {
        _scope = _factory.Services.CreateScope();
        _db = _scope.ServiceProvider.GetRequiredService<TowerDbContext>();
        _users = _scope.ServiceProvider.GetRequiredService<UserAccessor>();
        await _db.Database.BeginTransactionAsync();
    }

    // Disposing the context rolls its transaction back.
    [TearDown]
    public void DisposeContext()
    {
        _db.Dispose();
        _scope.Dispose();
    }

    [Test]
    public async Task SignIn_CreatesAUserWithNoUsernameYet()
    {
        UserSession session = await _users.SignInAsync(new DiscordProfile(76561198000000001, "https://cdn.discordapp.com/avatars/76561198000000001/ravah.png"), CancellationToken.None);

        User user = await _db.Users.AsNoTracking().SingleAsync(row => row.Id == session.UserId);

        using (Assert.EnterMultipleScope())
        {
            Assert.That(user.DiscordId, Is.EqualTo(76561198000000001));
            Assert.That(user.Username, Is.Null);
            Assert.That(user.AvatarUrl, Is.EqualTo("https://cdn.discordapp.com/avatars/76561198000000001/ravah.png"));
            Assert.That(user.UserRole, Is.EqualTo(Role.User));
            Assert.That(user.IsBanned, Is.False);
        }
    }

    [Test]
    public async Task SignIn_FindsTheSameUser_AndRefreshesTheAvatar_OnLaterSignIns()
    {
        int first = (await _users.SignInAsync(new DiscordProfile(76561198000000001, "https://cdn.discordapp.com/avatars/76561198000000001/old.png"), CancellationToken.None)).UserId;
        await _users.SetUsernameAsync(first, "Ravah", CancellationToken.None);
        int changed = (await _users.SignInAsync(new DiscordProfile(76561198000000001, "https://cdn.discordapp.com/avatars/76561198000000001/new.png"), CancellationToken.None)).UserId;

        CurrentUser? user = await _users.GetCurrentAsync(first, CancellationToken.None);

        using (Assert.EnterMultipleScope())
        {
            Assert.That(changed, Is.EqualTo(first));
            Assert.That(user?.Username, Is.EqualTo("Ravah"));
            Assert.That(user?.AvatarUrl, Is.EqualTo("https://cdn.discordapp.com/avatars/76561198000000001/new.png"));
        }
    }

    // How a user from when sign-in was Steam's comes back: their Discord ID is set by hand, and they sign in to the same account.
    [Test]
    public async Task SignIn_FindsAUserWhoseDiscordIdWasSetByHand()
    {
        int id = await NewUserAsync(76561198000000001);
        await _users.SetUsernameAsync(id, "Ravah", CancellationToken.None);

        UserSession session = await _users.SignInAsync(new DiscordProfile(76561198000000001, "https://cdn.discordapp.com/avatars/76561198000000001/ravah.png"), CancellationToken.None);

        using (Assert.EnterMultipleScope())
        {
            Assert.That(session.UserId, Is.EqualTo(id));
            Assert.That(await _db.Users.CountAsync(user => user.DiscordId == 76561198000000001), Is.EqualTo(1));
        }
    }

    [Test]
    public async Task SetUsername_GivesTheUserTheUsername()
    {
        int id = await NewUserAsync(76561198000000001);

        SetUsernameResult result = await _users.SetUsernameAsync(id, "Ravah", CancellationToken.None);

        using (Assert.EnterMultipleScope())
        {
            Assert.That(result, Is.EqualTo(SetUsernameResult.Set));
            Assert.That((await _users.GetCurrentAsync(id, CancellationToken.None))?.Username, Is.EqualTo("Ravah"));
        }
    }

    [Test]
    public async Task IsTaken_IgnoresCase()
    {
        await _users.SetUsernameAsync(await NewUserAsync(76561198000000001), "Ravah", CancellationToken.None);

        Assert.That(await _users.IsTakenAsync("rAVAH", CancellationToken.None), Is.True);
        Assert.That(await _users.IsTakenAsync("Vaton", CancellationToken.None), Is.False);
    }

    [TestCase("Admin")]
    [TestCase("TowerHub")]
    [TestCase("tower_hub")]
    [TestCase("Bonfire-Studios")]
    [TestCase("TowerHub_Official")]
    [TestCase("arkheron-official")]
    public void IsReserved_IgnoresCaseUnderscoresAndHyphens(string username)
    {
        Assert.That(UserAccessor.IsReserved(username), Is.True);
    }

    [Test]
    public void IsReserved_AllowsAUsernameThatOnlyContainsAReservedOne()
    {
        Assert.That(UserAccessor.IsReserved("Admiral_Mod"), Is.False);
    }

    [Test]
    public async Task SetUsername_NeverChangesAUsernameOnceSet()
    {
        int id = await NewUserAsync(76561198000000001);
        await _users.SetUsernameAsync(id, "Ravah", CancellationToken.None);

        SetUsernameResult result = await _users.SetUsernameAsync(id, "Vaton", CancellationToken.None);

        using (Assert.EnterMultipleScope())
        {
            Assert.That(result, Is.EqualTo(SetUsernameResult.AlreadySet));
            Assert.That((await _users.GetCurrentAsync(id, CancellationToken.None))?.Username, Is.EqualTo("Ravah"));
        }
    }

    [Test]
    public async Task SetUsername_ReportsTaken_WhenSomeoneElseHasItInAnyCase()
    {
        await _users.SetUsernameAsync(await NewUserAsync(76561198000000001), "Ravah", CancellationToken.None);
        int other = await NewUserAsync(76561198000000002);

        // The unique violation aborts the test's transaction, so roll back to here to read afterwards.
        IDbContextTransaction transaction = _db.Database.CurrentTransaction!;
        await transaction.CreateSavepointAsync("BeforeTaken");
        SetUsernameResult result = await _users.SetUsernameAsync(other, "rAVAH", CancellationToken.None);
        await transaction.RollbackToSavepointAsync("BeforeTaken");

        using (Assert.EnterMultipleScope())
        {
            Assert.That(result, Is.EqualTo(SetUsernameResult.Taken));
            Assert.That((await _users.GetCurrentAsync(other, CancellationToken.None))?.Username, Is.Null);
        }
    }

    [Test]
    public async Task GetCurrent_ReturnsNull_ForAnIdWithNoUser()
    {
        Assert.That(await _users.GetCurrentAsync(-1, CancellationToken.None), Is.Null);
    }

    private async Task<int> NewUserAsync(long discordId)
    {
        User user = new User { DiscordId = discordId };
        _db.Users.Add(user);
        await _db.SaveChangesAsync();
        return user.Id;
    }
}
