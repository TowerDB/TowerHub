using Microsoft.EntityFrameworkCore;
using Tower.Server.Models.Entities;
using Tower.Server.Models.Responses;
using Tower.Server.Utilities;
using Tower.Server.Utilities.Auth;
using Tower.Server.Utilities.Extensions;

namespace Tower.Server.Accessors;

public class UserAccessor(TowerDbContext db)
{
    private static readonly HashSet<string> ReservedUsernames =
    [
        "admin", "administrator", "moderator", "mod", "staff", "support", "official", "system",
        "tower", "towerhub", "towerdb", "arkheron", "bonfire", "bonfirestudios", "steam", "valve",
        "towerhubofficial", "arkheronofficial",
        "anonymous", "deleted", "null", "undefined",
    ];

    /// <summary>Null when there's no such user, such as an account deleted while its cookie was still valid.</summary>
    public async Task<CurrentUser?> GetCurrentAsync(int id, CancellationToken cancellationToken)
    {
        return await db.Users.AsNoTracking()
            .Where(user => user.Id == id)
            .Select(user => new CurrentUser(user.Id, user.Username, user.AvatarUrl, user.UserRole, user.IsBanned))
            .SingleOrDefaultAsync(cancellationToken);
    }

    /// <summary>Null when there's no such user, or they have no username to show their page under.</summary>
    public async Task<UserProfile?> GetProfileAsync(int id, CancellationToken cancellationToken)
    {
        return await db.Users.AsNoTracking()
            .Where(user => user.Id == id && user.Username != null)
            .Select(user => new UserProfile(user.Id, user.Username!, user.AvatarUrl))
            .SingleOrDefaultAsync(cancellationToken);
    }

    /// <summary>
    /// Creates the user on their first sign-in, with no username until they choose one, and returns their Id. Every
    /// sign-in refreshes the avatar.
    /// </summary>
    public async Task<int> SignInAsync(SteamProfile profile, CancellationToken cancellationToken)
    {
        User? user = await db.Users.SingleOrDefaultAsync(existing => existing.SteamId == profile.SteamId, cancellationToken);
        if (user is null)
        {
            user = new User { SteamId = profile.SteamId };
            db.Users.Add(user);
        }

        user.AvatarUrl = profile.AvatarUrl ?? user.AvatarUrl;
        await db.SaveChangesAsync(cancellationToken);
        return user.Id;
    }

    /// <summary>
    /// Gives the user a username, and returns false when they already have one. It never changes after. Callers check
    /// <see cref="IsReserved"/> and <see cref="IsTakenAsync"/> first.
    /// </summary>
    public async Task<bool> SetUsernameAsync(int id, string username, CancellationToken cancellationToken)
    {
        int updated = await db.Users.Where(user => user.Id == id && user.Username == null)
            .ExecuteUpdateAsync(set => set.SetProperty(user => user.Username, username), cancellationToken);
        return updated == 1;
    }

    /// <summary>Dipshit prevention</summary>
    public static bool IsReserved(string username)
    {
        return ReservedUsernames.Contains(username.Replace("_", "").Replace("-", "").ToLowerInvariant());
    }

    /// <summary>
    /// The usernames of those who have published a guide, once each and in alphabetical order. The search, which can be null, keeps
    /// those containing it, ignoring case.
    /// </summary>
    public async Task<List<string>> GetGuideAuthorsAsync(string? search, int take, CancellationToken cancellationToken)
    {
        return await GetUsernamesAsync(db.Users.Where(user => db.Guides.Any(guide => guide.AuthorId == user.Id)), search, take, cancellationToken);
    }

    /// <summary>
    /// The usernames of those who have published a build, once each and in alphabetical order. The search, which can be null, keeps
    /// those containing it, ignoring case.
    /// </summary>
    public async Task<List<string>> GetBuildAuthorsAsync(string? search, int take, CancellationToken cancellationToken)
    {
        return await GetUsernamesAsync(db.Users.Where(user => db.Builds.Any(build => build.AuthorId == user.Id)), search, take, cancellationToken);
    }

    public async Task<bool> IsTakenAsync(string username, CancellationToken cancellationToken)
    {
        string lowered = username.ToLowerInvariant();
        return await db.Users.AnyAsync(user => user.Username!.ToLower() == lowered, cancellationToken);
    }

    private static async Task<List<string>> GetUsernamesAsync(IQueryable<User> users, string? search, int take, CancellationToken cancellationToken)
    {
        IQueryable<User> named = users.AsNoTracking().Where(user => user.Username != null);
        if (search is not null)
        {
            string pattern = search.ToLikePattern();
            named = named.Where(user => EF.Functions.ILike(user.Username!, pattern, StringExtensions.LikeEscape));
        }

        return await named
            .OrderBy(user => user.Username)
            .Take(take)
            .Select(user => user.Username!)
            .ToListAsync(cancellationToken);
    }
}
