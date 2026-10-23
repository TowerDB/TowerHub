using Tower.Server.Utilities.Extensions;

namespace Tower.Server.Utilities;

public static class Slugs
{
    /// <summary>Makes a slug from the name and claims it, adding -2, -3 and so on when it's already taken.</summary>
    public static string Claim(string name, HashSet<string> taken)
    {
        string slug = name.ToSlug();
        string unique = slug;
        for (int suffix = 2; !taken.Add(unique); suffix++)
        {
            unique = $"{slug}-{suffix}";
        }

        return unique;
    }
}
