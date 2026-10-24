using System.Collections.Specialized;
using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Serialization;
using System.Web;
using Tower.Server.Models.Steam;

namespace Tower.Server.Tests;

/// <summary>
/// Stands in for Steam's news API. While online it serves the announcements a test gives it the way GetNewsForApp does: newest
/// first, up to count, and only those posted at or before enddate. While offline every request fails, as if Steam were down.
/// </summary>
public class FakeSteam
{
    private const int AppId = 3333850;

    // Steam's own field names. It leaves out the tags of an announcement that has none.
    private static readonly JsonSerializerOptions Json = new()
    {
        PropertyNamingPolicy = JsonNamingPolicy.SnakeCaseLower,
        DefaultIgnoreCondition = JsonIgnoreCondition.WhenWritingNull,
    };

    public bool IsOnline { get; set; }
    /// <summary>Takes down only the events page, which carries the cover art.</summary>
    public bool EventsAreDown { get; set; }
    public List<SteamNewsItem> Announcements { get; } = [];
    /// <summary>The cover art file of each announcement that has one, by Gid.</summary>
    public Dictionary<string, string> Covers { get; } = [];
    /// <summary>How many requests reached it, online or not.</summary>
    public int Requests { get; private set; }

    private record Response(AppNews Appnews);

    private record AppNews(int Appid, List<NewsItem> Newsitems, int Count);

    // Every field Steam sends, including the ones the importer doesn't read.
    private record NewsItem(string Gid, string Title, string Url, bool IsExternalUrl, string Author, string Contents, string Feedlabel, long Date, string Feedname, int FeedType, int Appid, List<string>? Tags);

    private class Handler(FakeSteam steam) : HttpMessageHandler
    {
        // The page Steam builds the community hub from. Each event's settings are JSON inside the JSON, with a file for each language.
        private HttpResponseMessage CreateEventsResponse()
        {
            // Steam's events have ids of their own, so the time an announcement was posted is all that links them.
            List<Dictionary<string, object>> events = steam.Covers
                .Select(cover => new Dictionary<string, object>
                {
                    ["announcement_body"] = new Dictionary<string, object>
                    {
                        ["gid"] = $"7{cover.Key}",
                        ["clanid"] = "45783223",
                        ["posttime"] = steam.Announcements.Single(announcement => announcement.Gid == cover.Key).Date,
                    },
                    ["jsondata"] = JsonSerializer.Serialize(new Dictionary<string, string?[]> { ["localized_capsule_image"] = [cover.Value, null, null] }),
                })
                .ToList();
            return new HttpResponseMessage(HttpStatusCode.OK)
            {
                Content = JsonContent.Create(new Dictionary<string, object> { ["success"] = 1, ["events"] = events }),
            };
        }

        protected override Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancellationToken)
        {
            steam.Requests++;
            if (!steam.IsOnline)
            {
                return Task.FromResult(new HttpResponseMessage(HttpStatusCode.ServiceUnavailable));
            }

            if (request.RequestUri!.AbsolutePath.Contains("ajaxgetadjacentpartnerevents", StringComparison.Ordinal))
            {
                return Task.FromResult(steam.EventsAreDown ? new HttpResponseMessage(HttpStatusCode.ServiceUnavailable) : CreateEventsResponse());
            }

            NameValueCollection query = HttpUtility.ParseQueryString(request.RequestUri!.Query);
            long endDate = query["enddate"] is string end ? long.Parse(end) : long.MaxValue;
            List<NewsItem> newsItems = steam.Announcements
                .Where(announcement => announcement.Date <= endDate)
                .OrderByDescending(announcement => announcement.Date)
                .Take(int.Parse(query["count"]!))
                .Select(announcement => new NewsItem(
                    announcement.Gid,
                    announcement.Title,
                    $"https://steamstore-a.akamaihd.net/news/externalpost/steam_community_announcements/{announcement.Gid}",
                    true,
                    "King Athdhea",
                    announcement.Contents,
                    "Community Announcements",
                    announcement.Date,
                    "steam_community_announcements",
                    1,
                    AppId,
                    announcement.Tags))
                .ToList();
            HttpResponseMessage response = new(HttpStatusCode.OK)
            {
                Content = JsonContent.Create(new Response(new AppNews(AppId, newsItems, steam.Announcements.Count)), options: Json),
            };
            return Task.FromResult(response);
        }
    }

    public HttpMessageHandler CreateHandler()
    {
        return new Handler(this);
    }
}
