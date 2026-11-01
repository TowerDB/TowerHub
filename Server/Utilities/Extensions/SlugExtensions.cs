using Microsoft.EntityFrameworkCore;
using Tower.Server.Models.Entities;

namespace Tower.Server.Utilities.Extensions;

public static class SlugExtensions
{
    /// <summary>How often a create claims a slug again when a racing request took the one it chose, before giving up.</summary>
    public const int ClaimAttempts = 5;

    /// <summary>
    /// Saves the entity that <paramref name="create"/> builds, which claims its slug from the ones taken. When a racing
    /// request takes that slug first, the unique index refuses the save and this builds the entity again with the next one.
    /// </summary>
    public static async Task<T> AddWithClaimedSlugAsync<T>(this DbContext db, Func<CancellationToken, Task<T>> create, CancellationToken cancellationToken)
        where T : class, ISlugged
    {
        for (int attempt = 1; ; attempt++)
        {
            T entity = await create(cancellationToken);
            db.Add(entity);
            try
            {
                await db.SaveChangesAsync(cancellationToken);
                return entity;
            }
            catch (DbUpdateException exception) when (exception.IsUniqueViolation() && attempt < ClaimAttempts)
            {
                db.ChangeTracker.Clear();
            }
        }
    }

    /// <summary>
    /// The slugs in use, lowercase, that something called this could collide with, which are its base slug and any with a
    /// number after it, along with the reserved ones.
    /// </summary>
    public static async Task<HashSet<string>> GetTakenSlugsAsync<T>(this IQueryable<T> source, string name, string fallback, string[] reserved, CancellationToken cancellationToken)
        where T : class, ISlugged
    {
        string slug = Slugs.Base(name, fallback);
        string prefix = $"{slug}-";
        List<string> slugs = await source
            .Select(entity => entity.Slug.ToLower())
            .Where(taken => taken == slug || taken.StartsWith(prefix))
            .ToListAsync(cancellationToken);
        return [.. slugs, .. reserved];
    }
}
