using System.Linq.Expressions;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage;
using Tower.Server.Enums;
using Tower.Server.Models.Entities;
using Tower.Server.Models.Requests;
using Tower.Server.Models.Responses;
using Tower.Server.Utilities;
using Tower.Server.Utilities.Auth;
using Tower.Server.Utilities.Cache;
using Tower.Server.Utilities.Extensions;

namespace Tower.Server.Accessors;

public class UserAccessor(TowerDbContext db, GuideCache guideCache, BuildCache buildCache, ClipCache clipCache)
{
    // Their rows in "Badges".
    private const int AdminBadgeId = 1;
    private const int CreatorBadgeId = 2;

    private static readonly HashSet<string> ReservedUsernames =
    [
        "admin", "administrator", "moderator", "mod", "staff", "support", "official", "system",
        "tower", "towerhub", "towerdb", "arkheron", "bonfire", "bonfirestudios", "steam", "valve", "discord",
        "towerhubofficial", "arkheronofficial",
        "anonymous", "deleted", "null", "undefined",
    ];

    // No admin bans another, or themselves. TowerHub's own accounts have the made-up Discord IDs 1 and 2 and are never banned.
    private static readonly Expression<Func<User, bool>> IsBannable = user => user.UserRole != Role.Admin && user.DiscordId > 2;

    /// <summary>Null when there's no such user, such as an account deleted while its cookie was still valid.</summary>
    public async Task<CurrentUser?> GetCurrentAsync(int id, CancellationToken cancellationToken)
    {
        return await db.Users.AsNoTracking()
            .Where(user => user.Id == id)
            .Select(user => new CurrentUser(
                user.Id,
                user.Username,
                user.AvatarUrl,
                user.UserRole,
                user.DisplayedBadge.ToSummary(),
                user.Badges.OrderBy(earned => earned.BadgeId).Select(earned => earned.Badge.ToSummary()).ToList(),
                user.IsBanned))
            .SingleOrDefaultAsync(cancellationToken);
    }

    /// <summary>
    /// Brings the user's role badges in line with their role, which is only ever changed in the database, and returns them as
    /// they are after. Writes nothing when they already match. An admin gets the Admin badge, and keeps a Creator badge they
    /// have. A new badge is shown if no other is.
    /// </summary>
    public async Task<CurrentUser> SyncRoleBadgesAsync(CurrentUser user, CancellationToken cancellationToken)
    {
        int? roleBadgeId = user.Role switch
        {
            Role.Admin => AdminBadgeId,
            Role.Creator => CreatorBadgeId,
            _ => null,
        };
        List<int> lostIds = user.Badges
            .Select(badge => badge.Id)
            .Where(id => (id == AdminBadgeId && user.Role != Role.Admin) || (id == CreatorBadgeId && user.Role == Role.User))
            .ToList();
        int? gainedId = user.Badges.Any(badge => badge.Id == roleBadgeId) ? null : roleBadgeId;
        if (lostIds.Count == 0 && gainedId is null)
        {
            return user;
        }

        if (lostIds.Count > 0)
        {
            // The database stops showing a badge that's taken away.
            await db.UserBadges.Where(earned => earned.UserId == user.Id && lostIds.Contains(earned.BadgeId))
                .ExecuteDeleteAsync(cancellationToken);
        }

        if (gainedId is not null)
        {
            await AddBadgeAsync(user.Id, gainedId.Value, cancellationToken);
            await db.Users.Where(row => row.Id == user.Id && row.DisplayedBadgeId == null)
                .ExecuteUpdateAsync(set => set.SetProperty(row => row.DisplayedBadgeId, gainedId), cancellationToken);
        }

        return await GetCurrentAsync(user.Id, cancellationToken) ?? user;
    }

    /// <summary>
    /// Null when there's no such user, or they have no username to show their page under. The viewer is null when no one is
    /// signed in.
    /// </summary>
    public async Task<UserProfile?> GetProfileAsync(int id, CurrentUser? viewer, CancellationToken cancellationToken)
    {
        UserProfile? profile = await db.Users.AsNoTracking()
            .Where(user => user.Id == id && user.Username != null)
            .Select(user => new UserProfile(user.Id, user.Username!, user.DisplayedBadge.ToSummary(), user.AvatarUrl, user.IsBanned, false))
            .SingleOrDefaultAsync(cancellationToken);
        if (profile is null || profile.IsBanned || viewer is null || !viewer.IsAdmin())
        {
            return profile;
        }

        bool canBan = await db.Users.AsNoTracking()
            .Where(user => user.Id == id)
            .Where(IsBannable)
            .AnyAsync(cancellationToken);
        return profile with { CanBan = canBan };
    }

    /// <summary>
    /// Shows the badge beside the user's name, or none when the id is null. Callers check the user has earned it, which the
    /// database also enforces.
    /// </summary>
    public async Task SetBadgeAsync(int id, int? badgeId, CancellationToken cancellationToken)
    {
        await db.Users.Where(user => user.Id == id)
            .ExecuteUpdateAsync(set => set.SetProperty(user => user.DisplayedBadgeId, badgeId), cancellationToken);
    }

    /// <summary>
    /// Bans the user and deletes what the request asks for, all or nothing. Returns false when there's no such user or they
    /// can't be banned. Banning a user again only deletes. A banned user stays signed in, but every action checks the ban.
    /// </summary>
    public async Task<bool> BanAsync(int id, BanRequest request, CancellationToken cancellationToken)
    {
        await using IDbContextTransaction transaction = await db.Database.BeginTransactionAsync(cancellationToken);
        int banned = await db.Users.Where(user => user.Id == id)
            .Where(IsBannable)
            .ExecuteUpdateAsync(set => set.SetProperty(user => user.IsBanned, true), cancellationToken);
        if (banned == 0)
        {
            return false;
        }

        if (request.DeleteCommentsAndRatings)
        {
            await db.NewsComments.Where(comment => comment.AuthorId == id).ExecuteDeleteAsync(cancellationToken);
            await db.GuideComments.Where(comment => comment.AuthorId == id).ExecuteDeleteAsync(cancellationToken);
            await db.BuildComments.Where(comment => comment.AuthorId == id).ExecuteDeleteAsync(cancellationToken);
            await db.GuideRatings.Where(rating => rating.UserId == id).ExecuteDeleteAsync(cancellationToken);
            await db.BuildRatings.Where(rating => rating.UserId == id).ExecuteDeleteAsync(cancellationToken);
            await db.ClipRatings.Where(rating => rating.UserId == id).ExecuteDeleteAsync(cancellationToken);
        }

        if (request.DeleteGuidesAndBuilds)
        {
            await db.Guides.Where(guide => guide.AuthorId == id).ExecuteDeleteAsync(cancellationToken);
            await db.Builds.Where(build => build.AuthorId == id).ExecuteDeleteAsync(cancellationToken);
            await db.Clips.Where(clip => clip.SubmitterId == id).ExecuteDeleteAsync(cancellationToken);
        }

        await transaction.CommitAsync(cancellationToken);
        if (request.DeleteCommentsAndRatings || request.DeleteGuidesAndBuilds)
        {
            // Their clips, or their likes on a clip, count in the standings.
            clipCache.Invalidate();
        }

        if (request.DeleteGuidesAndBuilds)
        {
            // Bans are rare, so dropping every cached guide and build beats finding which were theirs.
            guideCache.Invalidate();
            buildCache.Invalidate();
        }

        return true;
    }

    /// <summary>
    /// Creates the user on their first sign-in, with no username until they choose one, and returns the session for their
    /// cookie. Every sign-in refreshes the avatar.
    /// </summary>
    public async Task<UserSession> SignInAsync(DiscordProfile profile, CancellationToken cancellationToken)
    {
        try
        {
            return await SaveSignInAsync(profile, cancellationToken);
        }
        catch (DbUpdateException exception) when (exception.IsUniqueViolation())
        {
            // A second sign-in from the same Discord account created the user first, so this one finds them.
            db.ChangeTracker.Clear();
            return await SaveSignInAsync(profile, cancellationToken);
        }
    }

    private async Task<UserSession> SaveSignInAsync(DiscordProfile profile, CancellationToken cancellationToken)
    {
        User? user = await db.Users.SingleOrDefaultAsync(existing => existing.DiscordId == profile.DiscordId, cancellationToken);
        if (user is null)
        {
            user = new User { DiscordId = profile.DiscordId };
            db.Users.Add(user);
        }

        user.AvatarUrl = profile.AvatarUrl;
        await db.SaveChangesAsync(cancellationToken);
        return new UserSession(user.Id);
    }

    /// <summary>
    /// Gives the user a username unless they already have one, which never changes after. Callers check
    /// <see cref="IsReserved"/> and <see cref="IsTakenAsync"/> first, but someone can still take it in between.
    /// </summary>
    public async Task<SetUsernameResult> SetUsernameAsync(int id, string username, CancellationToken cancellationToken)
    {
        try
        {
            int updated = await db.Users.Where(user => user.Id == id && user.Username == null)
                .ExecuteUpdateAsync(set => set.SetProperty(user => user.Username, username), cancellationToken);
            return updated == 1 ? SetUsernameResult.Set : SetUsernameResult.AlreadySet;
        }
        catch (Exception exception) when (exception.IsUniqueViolation())
        {
            return SetUsernameResult.Taken;
        }
    }

    /// <summary>Dipshit prevention</summary>
    public static bool IsReserved(string username)
    {
        return ReservedUsernames.Contains(username.Replace("_", "").Replace("-", "").ToLowerInvariant());
    }

    /// <summary>
    /// The usernames of those who have published a guide, once each and in alphabetical order. The search, which can be null, keeps
    /// those starting with it, ignoring case.
    /// </summary>
    public async Task<List<string>> GetGuideAuthorsAsync(string? search, int take, CancellationToken cancellationToken)
    {
        return await GetUsernamesAsync(db.Users.Where(user => db.Guides.Any(guide => guide.AuthorId == user.Id && guide.IsPublished)), search, take, cancellationToken);
    }

    /// <summary>
    /// The usernames of those who have published a build, once each and in alphabetical order. The search, which can be null, keeps
    /// those starting with it, ignoring case.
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

    private async Task AddBadgeAsync(int userId, int badgeId, CancellationToken cancellationToken)
    {
        db.UserBadges.Add(new UserBadge { UserId = userId, BadgeId = badgeId });
        try
        {
            await db.SaveChangesAsync(cancellationToken);
        }
        catch (DbUpdateException exception) when (exception.IsUniqueViolation())
        {
            // Another request added it first.
            db.ChangeTracker.Clear();
        }
    }

    private static async Task<List<string>> GetUsernamesAsync(IQueryable<User> users, string? search, int take, CancellationToken cancellationToken)
    {
        IQueryable<User> named = users.AsNoTracking().Where(user => user.Username != null);
        if (search is not null)
        {
            string lowered = search.ToLowerInvariant();
            named = named.Where(user => user.Username!.ToLower().StartsWith(lowered));
        }

        return await named
            .OrderBy(user => user.Username)
            .Take(take)
            .Select(user => user.Username!)
            .ToListAsync(cancellationToken);
    }
}
