using System.Text.Json;
using Microsoft.AspNetCore.Authentication;

namespace Tower.Server.Utilities.Auth;

/// <summary>The Steam account behind a sign-in.</summary>
/// <param name="AvatarUrl">On Steam's image servers. Null when there's no Steam Web API key to read the profile with.</param>
public record SteamProfile(long SteamId, string? AvatarUrl)
{
    private const string IdentifierPrefix = "https://steamcommunity.com/openid/id/";

    /// <summary>Reads the OpenID claimed identifier and, if the handler fetched one, Steam's GetPlayerSummaries response.</summary>
    public static SteamProfile From(string? identifier, JsonDocument? summaries)
    {
        if (identifier is null || !identifier.StartsWith(IdentifierPrefix, StringComparison.Ordinal) || !long.TryParse(identifier[IdentifierPrefix.Length..], out long steamId))
        {
            throw new AuthenticationFailureException($"Steam returned an identifier with no SteamID64: {identifier}");
        }

        JsonElement player = summaries?.RootElement.GetProperty("response").GetProperty("players").EnumerateArray().FirstOrDefault() ?? default;
        return new SteamProfile(steamId, ReadText(player, "avatarfull"));
    }

    private static string? ReadText(JsonElement player, string property)
    {
        if (player.ValueKind != JsonValueKind.Object || !player.TryGetProperty(property, out JsonElement value) || string.IsNullOrWhiteSpace(value.GetString()))
        {
            return null;
        }

        return value.GetString()!.Trim();
    }
}
