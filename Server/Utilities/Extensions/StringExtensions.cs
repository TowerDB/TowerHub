using System.Text.RegularExpressions;

namespace Tower.Server.Utilities.Extensions;

public static partial class StringExtensions
{
    /// <summary>
    /// The escape character in <see cref="ToLikePattern"/>'s patterns. Pass it to EF.Functions.ILike, because without one
    /// Npgsql turns escaping off, and the escaped wildcards would match a backslash.
    /// </summary>
    public const string LikeEscape = "\\";

    /// <summary>Turns text into a LIKE pattern that matches any text containing it, with LIKE's own wildcards in it escaped.</summary>
    public static string ToLikePattern(this string text)
    {
        return $"%{text.Replace(LikeEscape, LikeEscape + LikeEscape).Replace("%", LikeEscape + "%").Replace("_", LikeEscape + "_")}%";
    }

    /// <summary>Turns a name into a URL slug: "Wrath Cleaver" becomes wrath-cleaver. Apostrophes are dropped rather than becoming hyphens.</summary>
    public static string ToSlug(this string name)
    {
        return SlugSeparators().Replace(Quotes().Replace(name.ToLowerInvariant(), ""), "-").Trim('-');
    }

    /// <summary>Matches straight and curly quotes, which slugs drop.</summary>
    [GeneratedRegex("['\"’]")]
    private static partial Regex Quotes();

    /// <summary>Matches each run of characters a slug can't contain, which becomes one hyphen.</summary>
    [GeneratedRegex("[^a-z0-9]+")]
    private static partial Regex SlugSeparators();
}
