using System.Text.Json;
using Microsoft.AspNetCore.Authentication;

namespace Tower.Server.Utilities.Auth;

/// <summary>The Discord account behind a sign-in.</summary>
/// <param name="AvatarUrl">On Discord's image servers. One of Discord's default avatars when the account has none of its own.</param>
public record DiscordProfile(long DiscordId, string AvatarUrl)
{
    private const string Cdn = "https://cdn.discordapp.com";
    private const int DefaultAvatarCount = 6;

    /// <summary>Reads Discord's /users/@me response.</summary>
    public static DiscordProfile From(JsonElement user)
    {
        if (user.ValueKind != JsonValueKind.Object
            || !user.TryGetProperty("id", out JsonElement id)
            || id.ValueKind != JsonValueKind.String
            || !long.TryParse(id.GetString(), out long discordId))
        {
            throw new AuthenticationFailureException("Discord returned a user with no id.");
        }

        string? avatar = user.TryGetProperty("avatar", out JsonElement hash) && hash.ValueKind == JsonValueKind.String ? hash.GetString() : null;
        // .png gives a still frame of an animated avatar. The default avatar is picked the way Discord's own apps pick it.
        string avatarUrl = string.IsNullOrWhiteSpace(avatar)
            ? $"{Cdn}/embed/avatars/{(discordId >> 22) % DefaultAvatarCount}.png"
            : $"{Cdn}/avatars/{discordId}/{avatar.Trim()}.png?size=256";
        return new DiscordProfile(discordId, avatarUrl);
    }
}
