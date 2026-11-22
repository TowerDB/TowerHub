using System.Text.RegularExpressions;
using Microsoft.AspNetCore.WebUtilities;
using Microsoft.Extensions.Primitives;
using Tower.Server.Enums;
using Tower.Server.Models.Clips;

namespace Tower.Server.Utilities;

/// <summary>
/// Reads which video a YouTube, Twitch or Medal link points at, so every way of sharing the same clip names the same video
/// and it can't be submitted twice. The client builds each platform's player and link from the video (clips.js), so a new
/// platform changes both, along with frame-src in the content security policy.
/// </summary>
public static class ClipLinks
{
    private static readonly HashSet<string> YouTubeHosts = ["youtube.com", "www.youtube.com", "m.youtube.com", "www.youtube-nocookie.com"];
    private static readonly HashSet<string> TwitchHosts = ["twitch.tv", "www.twitch.tv", "m.twitch.tv"];
    private static readonly HashSet<string> MedalHosts = ["medal.tv", "www.medal.tv"];
    private static readonly HashSet<string> YouTubePaths = ["shorts", "live", "embed"];
    private static readonly HashSet<string> MedalClipPaths = ["clip", "clips"];
    private static readonly Regex YouTubeId = new("^[A-Za-z0-9_-]{11}$");
    // Twitch's slugs and Medal's ids are letters, numbers, underscores and hyphens.
    private static readonly Regex Slug = new("^[A-Za-z0-9_-]{1,100}$");

    /// <summary>The video, or null for a link that isn't to a YouTube video, a Twitch clip or a Medal clip.</summary>
    public static ClipVideo? Parse(string link)
    {
        if (!Uri.TryCreate(link.Trim(), UriKind.Absolute, out Uri? uri) || (uri.Scheme != Uri.UriSchemeHttps && uri.Scheme != Uri.UriSchemeHttp))
        {
            return null;
        }

        string host = uri.Host.ToLowerInvariant();
        string[] path = uri.AbsolutePath.Split('/', StringSplitOptions.RemoveEmptyEntries);
        Dictionary<string, StringValues> query = QueryHelpers.ParseQuery(uri.Query);
        ClipVideo? video = null;
        if (host == "youtu.be" && path.Length == 1)
        {
            video = new ClipVideo(ClipPlatform.YouTube, path[0]);
        }
        else if (YouTubeHosts.Contains(host) && path is ["watch"] && query.TryGetValue("v", out StringValues id))
        {
            video = new ClipVideo(ClipPlatform.YouTube, id.ToString());
        }
        else if (YouTubeHosts.Contains(host) && path.Length == 2 && YouTubePaths.Contains(path[0]))
        {
            video = new ClipVideo(ClipPlatform.YouTube, path[1]);
        }
        else if (host == "clips.twitch.tv" && path is ["embed"] && query.TryGetValue("clip", out StringValues clip))
        {
            video = new ClipVideo(ClipPlatform.Twitch, clip.ToString());
        }
        else if (host == "clips.twitch.tv" && path.Length == 1 && path[0] != "embed")
        {
            video = new ClipVideo(ClipPlatform.Twitch, path[0]);
        }
        else if (TwitchHosts.Contains(host) && path.Length >= 2 && path[^2] == "clip")
        {
            // A channel's clip (twitch.tv/{channel}/clip/{slug}), or the phone site's (m.twitch.tv/clip/{slug}).
            video = new ClipVideo(ClipPlatform.Twitch, path[^1]);
        }
        else if (MedalHosts.Contains(host))
        {
            video = FindMedalClip(path);
        }

        return video is not null && IsValid(video) ? video : null;
    }

    /// <summary>
    /// The id after clip or clips, as in medal.tv/clips/{id} or medal.tv/games/{game}/clips/{id}/{share code}. The share code
    /// isn't kept, since the same clip has many. A game's name comes after games, so a game called clips isn't taken for one.
    /// </summary>
    private static ClipVideo? FindMedalClip(string[] path)
    {
        for (int index = 0; index < path.Length - 1; index++)
        {
            if (MedalClipPaths.Contains(path[index]) && (index == 0 || path[index - 1] != "games"))
            {
                return new ClipVideo(ClipPlatform.Medal, path[index + 1]);
            }
        }

        return null;
    }

    private static bool IsValid(ClipVideo video)
    {
        return video.Platform == ClipPlatform.YouTube ? YouTubeId.IsMatch(video.VideoId) : Slug.IsMatch(video.VideoId);
    }
}
