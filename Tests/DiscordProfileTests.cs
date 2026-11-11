using System.Text.Json;
using Microsoft.AspNetCore.Authentication;
using Tower.Server.Utilities.Auth;

namespace Tower.Server.Tests;

public class DiscordProfileTests
{
    [Test]
    public void From_ReadsTheDiscordIdAndAvatar()
    {
        using JsonDocument user = JsonDocument.Parse("""{ "id": "80351110224678912", "username": "ravah", "avatar": "8342729096ea3675442027381ff50dfe" }""");

        DiscordProfile profile = DiscordProfile.From(user.RootElement);

        Assert.That(profile, Is.EqualTo(new DiscordProfile(FakeDiscord.RavahId, FakeDiscord.RavahAvatarUrl)));
    }

    [TestCase("""{ "id": "80351110224678912", "avatar": null }""")]
    [TestCase("""{ "id": "80351110224678912" }""")]
    public void From_GivesAnAccountWithNoAvatarOneOfDiscordsDefaults(string json)
    {
        using JsonDocument user = JsonDocument.Parse(json);

        DiscordProfile profile = DiscordProfile.From(user.RootElement);

        // (80351110224678912 >> 22) % 6 is 5.
        Assert.That(profile.AvatarUrl, Is.EqualTo("https://cdn.discordapp.com/embed/avatars/5.png"));
    }

    [TestCase("""{ "username": "ravah" }""")]
    [TestCase("""{ "id": "ravah" }""")]
    [TestCase("""{ "id": 80351110224678912 }""")]
    [TestCase("[]")]
    public void From_RejectsAUserWithNoId(string json)
    {
        using JsonDocument user = JsonDocument.Parse(json);

        Assert.Throws<AuthenticationFailureException>(() => DiscordProfile.From(user.RootElement));
    }
}
