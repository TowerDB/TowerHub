using Tower.Server.Utilities.Extensions;

namespace Tower.Server.Utilities;

public static class Slugs
{
    /// <summary>The slug a name makes before any -2 or -3 is added. A name with nothing a slug can hold, such as one in another alphabet, uses the fallback.</summary>
    public static string Base(string name, string fallback = "")
    {
        string slug = name.ToSlug();
        return slug.Length == 0 ? fallback : slug;
    }

    /// <summary>
    /// Makes a slug from the name and claims it, adding -2, -3 and so on when it's already taken. <paramref name="taken"/> needs
    /// only the slugs that are the name's base slug or start with it and a hyphen, which is what the GetTakenSlugsAsync methods return.
    /// </summary>
    public static string Claim(string name, HashSet<string> taken, string fallback = "")
    {
        string slug = Base(name, fallback);
        string unique = slug;
        for (int suffix = 2; !taken.Add(unique); suffix++)
        {
            unique = $"{slug}-{suffix}";
        }

        return unique;
    }
}
