using System.Net.Http.Json;

namespace Tower.Server.Utilities.Cache;

/// <summary>Posts to the Discord channel behind the cache webhook. Without a webhook configured it does nothing.</summary>
public class DiscordClient(HttpClient http, IConfiguration configuration)
{
    /// <summary>Discord rejects a message longer than this.</summary>
    public const int MaxMessageLength = 2000;

    private readonly string? _webhook = configuration["Discord:CacheWebhook"];

    public bool IsConfigured
    {
        get { return !string.IsNullOrWhiteSpace(_webhook); }
    }

    public async Task PostAsync(string content, CancellationToken cancellationToken)
    {
        if (!IsConfigured)
        {
            return;
        }

        using HttpResponseMessage response = await http.PostAsJsonAsync(
            _webhook,
            new { content, allowed_mentions = new { parse = Array.Empty<string>() } },
            cancellationToken);
        response.EnsureSuccessStatusCode();
    }
}
