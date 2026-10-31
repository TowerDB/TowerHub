using Microsoft.EntityFrameworkCore;
using Tower.Server.Models.Entities;

namespace Tower.Server.Utilities.Extensions;

public static class SlugExtensions
{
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
