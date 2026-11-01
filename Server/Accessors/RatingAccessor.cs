using Microsoft.EntityFrameworkCore;
using Tower.Server.Enums;
using Tower.Server.Models.Entities;
using Tower.Server.Models.Responses;
using Tower.Server.Utilities;
using Tower.Server.Utilities.Extensions;

namespace Tower.Server.Accessors;

public class RatingAccessor(TowerDbContext db, TimeProvider time)
{
    /// <summary>Null when there's no such guide or build. The user is null when no one is signed in.</summary>
    public async Task<RatingSummary?> GetSummaryAsync(RatingTarget target, int targetId, CurrentUser? user, CancellationToken cancellationToken)
    {
        int? authorId = await GetAuthorIdAsync(target, targetId, cancellationToken);
        if (authorId is null)
        {
            return null;
        }

        IQueryable<Rating> ratings = GetRatingsForTarget(target, targetId);
        int count = await ratings.CountAsync(cancellationToken);
        double? average = await ratings.AverageAsync(rating => (double?)rating.Value, cancellationToken);
        short? mine = user is null
            ? null
            : await ratings.Where(rating => rating.UserId == user.Id).Select(rating => (short?)rating.Value).SingleOrDefaultAsync(cancellationToken);
        // No one rates their own work.
        bool canRate = user is not null && !user.IsBanned && authorId != user.Id;
        return new RatingSummary(average, count, mine, canRate);
    }

    /// <summary>Null when there's no such published guide or build.</summary>
    public async Task<int?> GetAuthorIdAsync(RatingTarget target, int targetId, CancellationToken cancellationToken)
    {
        if (target == RatingTarget.Guides)
        {
            return await db.Guides.AsNoTracking()
                .Where(guide => guide.Id == targetId && guide.IsPublished)
                .Select(guide => (int?)guide.AuthorId)
                .SingleOrDefaultAsync(cancellationToken);
        }

        return await db.Builds.AsNoTracking()
            .Where(build => build.Id == targetId)
            .Select(build => (int?)build.AuthorId)
            .SingleOrDefaultAsync(cancellationToken);
    }

    /// <summary>Sets the user's rating, replacing their earlier one.</summary>
    public async Task SetAsync(RatingTarget target, int targetId, int userId, short value, CancellationToken cancellationToken)
    {
        try
        {
            await SaveAsync(target, targetId, userId, value, cancellationToken);
        }
        catch (DbUpdateException exception) when (exception.IsUniqueViolation())
        {
            // The user's other request inserted first, so this one replaces that rating.
            db.ChangeTracker.Clear();
            await SaveAsync(target, targetId, userId, value, cancellationToken);
        }
        catch (DbUpdateException exception) when (exception.IsForeignKeyViolation())
        {
            // The guide or build was deleted mid-request, which the caller sees when it reads the summary.
            db.ChangeTracker.Clear();
        }
    }

    private async Task SaveAsync(RatingTarget target, int targetId, int userId, short value, CancellationToken cancellationToken)
    {
        DateTimeOffset now = time.GetUtcNow();

        Rating? rating = await GetRatingsForTarget(target, targetId).AsTracking().Where(r => r.UserId == userId).SingleOrDefaultAsync(cancellationToken);
        if (rating is null)
        {
            rating = target == RatingTarget.Guides
                ? new GuideRating { GuideId = targetId, UserId = userId }
                : new BuildRating { BuildId = targetId, UserId = userId };
            db.Add(rating);
        }

        rating.Value = value;
        rating.RatedAt = now;
        await db.SaveChangesAsync(cancellationToken);
    }

    private IQueryable<Rating> GetRatingsForTarget(RatingTarget target, int targetId)
    {
        return target == RatingTarget.Guides
            ? db.GuideRatings.AsNoTracking().Where(rating => rating.GuideId == targetId)
            : db.BuildRatings.AsNoTracking().Where(rating => rating.BuildId == targetId);
    }
}
