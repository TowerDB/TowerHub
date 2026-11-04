using Microsoft.Extensions.DependencyInjection;
using Tower.Server.Utilities.Cache;

namespace Tower.Server.Tests;

public class TestHostTests
{
    // A developer's user secrets can hold the real webhook, and the tests ban and report users.
    [Test]
    public void Discord_IsNotConfigured_InTheTestHost()
    {
        using TowerApiFactory factory = new();

        DiscordClient discord = factory.Services.GetRequiredService<DiscordClient>();

        Assert.That(discord.IsConfigured, Is.False);
    }
}
