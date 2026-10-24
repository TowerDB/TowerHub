using System.Text.Json;
using Tower.Server.Models.Steam;
using Tower.Server.Utilities.Extensions;

namespace Tower.Server.Utilities.Cache;

/// <summary>Reads Arkheron's announcements from Steam's public news API, which needs no key.</summary>
public class SteamNewsClient(HttpClient http)
{
    // Arkheron's app on Steam.
    private const int AppId = 3333850;

    // Fails on a missing or null field rather than importing an announcement it only half read.
    private static readonly JsonSerializerOptions JsonOptions = new(JsonSerializerDefaults.Web)
    {
        RespectNullableAnnotations = true,
        RespectRequiredConstructorParameters = true,
    };

    /// <summary>
    /// The cover art of the latest announcements, as the addresses of their images by the time each was posted, in seconds
    /// since the Unix epoch. Steam's news API has none, so this reads the page Steam builds the community hub from. It holds
    /// the latest 100, and not every one has art. Its ids for announcements aren't the news API's, so only the time matches.
    /// </summary>
    public async Task<Dictionary<long, string>> GetCoverImagesAsync(CancellationToken cancellationToken)
    {
        string url = $"https://store.steampowered.com/events/ajaxgetadjacentpartnerevents/?appid={AppId}&count_before=0&count_after=100&lang_list=0";
        using JsonDocument response = await http.GetFromJsonAsync<JsonDocument>(url, cancellationToken) ?? throw new InvalidOperationException("Steam returned no events.");
        Dictionary<long, string> covers = [];
        if (!response.RootElement.TryGetProperty("events", out JsonElement events))
        {
            return covers;
        }

        foreach (JsonElement steamEvent in events.EnumerateArray())
        {
            if (steamEvent.TryGetProperty("announcement_body", out JsonElement body)
                && body.TryGetProperty("posttime", out JsonElement postTime)
                && body.TryGetProperty("clanid", out JsonElement clanId)
                && steamEvent.TryGetProperty("jsondata", out JsonElement data)
                && ReadCoverFile(data.GetString()) is string file)
            {
                // post time matches the news API, so this is how we match the cover to the article
                covers[postTime.GetInt64()] = $"{SteamMarkupExtensions.ClanImages}/{clanId.GetString()}/{file}";
            }
        }

        return covers;
    }

    // The event's settings are JSON inside the JSON. Its capsule image has a file for each language, English first.
    private static string? ReadCoverFile(string? data)
    {
        if (string.IsNullOrEmpty(data))
        {
            return null;
        }

        using JsonDocument settings = JsonDocument.Parse(data);
        if (settings.RootElement.TryGetProperty("localized_capsule_image", out JsonElement images)
            && images.ValueKind == JsonValueKind.Array
            && images.GetArrayLength() > 0
            && images[0].ValueKind == JsonValueKind.String)
        {
            return images[0].GetString();
        }

        return null;
    }

    /// <summary>
    /// Up to count announcements, newest first, with their whole contents. Given an end date, only those posted at or before it,
    /// in seconds since the Unix epoch.
    /// </summary>
    public async Task<List<SteamNewsItem>> GetAnnouncementsAsync(int count, long? endDate, CancellationToken cancellationToken)
    {
        // Without the feed, Steam mixes in press articles about the game. A maxlength of 0 sends the whole of each.
        string url = $"ISteamNews/GetNewsForApp/v2/?appid={AppId}&feeds=steam_community_announcements&maxlength=0&count={count}";
        if (endDate is not null)
        {
            url += $"&enddate={endDate}";
        }

        SteamNewsResponse response = await http.GetFromJsonAsync<SteamNewsResponse>(url, JsonOptions, cancellationToken) ?? throw new InvalidOperationException("Steam returned no news.");
        return response.AppNews.NewsItems;
    }
}
