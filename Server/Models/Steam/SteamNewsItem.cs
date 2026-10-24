namespace Tower.Server.Models.Steam;

/// <summary>One announcement from the game's Steam community page.</summary>
/// <param name="Gid">Steam's identifier for the announcement, a number too big for some JSON readers, so a string.</param>
/// <param name="Contents">Steam's BBCode.</param>
/// <param name="Date">When it was posted, in seconds since the Unix epoch.</param>
/// <param name="Tags">Missing when the announcement has none. Steam sets patchnotes on some patch notes, and moderation tags on others.</param>
public record SteamNewsItem(string Gid, string Title, string Contents, long Date, List<string>? Tags = null);
