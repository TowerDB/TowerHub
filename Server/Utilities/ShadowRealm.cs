using System.Text.RegularExpressions;
using Tower.Server.Accessors;
using Tower.Server.Enums;
using Tower.Server.Models.Requests;
using Tower.Server.Models.Responses;
using Tower.Server.Utilities.Cache;

namespace Tower.Server.Utilities;

/// <summary>
/// Bans a user who writes a blacklisted word into a build, guide or comment. The words match whole words only, ignoring case,
/// so "Scunthorpe" is safe. Admins are never banned. A ban here is automatic and deletes nothing: what the user wrote is
/// refused, so it was never saved.
/// </summary>
public class ShadowRealm(UserAccessor users, DiscordClient discord)
{
    /// <summary>What the refused write answers with, which the client shows as is.</summary>
    public const string BannedMessage = "Get banned idiot";

    /// <summary>Lowercase. A word is matched on its own, so "tranny" doesn't catch "trannies": list both.</summary>
    public static readonly IReadOnlyList<string> Words =
    [
        // Claude wrote all of these and I still feel gross
        "nigger", "niggers", "nigga", "niggas", "niglet", "niglets",
        "faggot", "faggots", "fag", "fags", "fagot", "fagots",
        "gook", "gooks", "spic", "spics", "wetback", "wetbacks", "beaner", "beaners",
        "coon", "coons", "darkie", "darkies", "jigaboo", "jigaboos", "porchmonkey", "porchmonkeys",
        "raghead", "ragheads", "towelhead", "towelheads", "sandnigger", "sandniggers",
        "tranny", "trannies", "shemale", "shemales",
    ];

    private static readonly Regex? Pattern = Words.Count == 0
        ? null
        : new Regex(@"(?<![\p{L}\p{N}])(?:" + string.Join("|", Words.Select(Regex.Escape)) + @")(?![\p{L}\p{N}])", RegexOptions.IgnoreCase | RegexOptions.CultureInvariant);

    /// <summary>The first blacklisted word in any of the texts, or null when there's none.</summary>
    public static string? Find(params string?[] texts)
    {
        if (Pattern is null)
        {
            return null;
        }

        foreach (string? text in texts)
        {
            Match? match = text is null ? null : Pattern.Match(text);
            if (match is { Success: true })
            {
                return match.Value.ToLowerInvariant();
            }
        }

        return null;
    }

    /// <summary>
    /// Bans the user and tells Discord when any of the texts has a blacklisted word, and returns whether it did. Where says what
    /// they were writing, such as "a comment". The caller then refuses the write.
    /// </summary>
    public async Task<bool> BanIfBlacklistedAsync(CurrentUser user, string where, string?[] texts, CancellationToken cancellationToken)
    {
        string? word = Find(texts);
        if (word is null || user.Role == Role.Admin)
        {
            return false;
        }

        if (await users.BanAsync(user.Id, new BanRequest(false, false), cancellationToken))
        {
            await discord.NotifyAsync($":hammer: {DiscordClient.Describe(user)} was banned automatically for writing `{word}` in {where}.", cancellationToken);
        }

        return true;
    }
}
