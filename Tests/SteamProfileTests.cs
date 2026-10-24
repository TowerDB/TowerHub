using System.Text.Json;
using Microsoft.AspNetCore.Authentication;
using Tower.Server.Utilities.Auth;

namespace Tower.Server.Tests;

public class SteamProfileTests
{
    public const string Identifier = "https://steamcommunity.com/openid/id/76561198000000001";

    /// <summary>The shape of Steam's GetPlayerSummaries response, trimmed to the fields that matter.</summary>
    public static JsonDocument Summaries(string avatarUrl)
    {
        return JsonDocument.Parse(JsonSerializer.Serialize(new
        {
            response = new
            {
                players = new[]
                {
                    new { steamid = "76561198000000001", personaname = "Ravah", avatar = "https://avatars.steamstatic.com/small.jpg", avatarfull = avatarUrl },
                },
            },
        }));
    }

    [Test]
    public void From_ReadsTheSteamIdAndFullSizeAvatar()
    {
        using JsonDocument summaries = Summaries(" https://avatars.steamstatic.com/ravah_full.jpg ");

        SteamProfile profile = SteamProfile.From(Identifier, summaries);

        Assert.That(profile, Is.EqualTo(new SteamProfile(76561198000000001, "https://avatars.steamstatic.com/ravah_full.jpg")));
    }

    [Test]
    public void From_HasNoAvatar_WhenSteamSentNoProfile()
    {
        SteamProfile profile = SteamProfile.From(Identifier, null);

        Assert.That(profile, Is.EqualTo(new SteamProfile(76561198000000001, null)));
    }

    [TestCase("https://example.com/openid/id/76561198000000001")]
    [TestCase("https://steamcommunity.com/openid/id/ravah")]
    [TestCase(null)]
    public void From_RejectsAnIdentifierWithNoSteamId(string? identifier)
    {
        Assert.Throws<AuthenticationFailureException>(() => SteamProfile.From(identifier, null));
    }
}
