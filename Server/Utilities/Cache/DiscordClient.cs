using System.Net.Http.Json;
using Tower.Server.Models.Responses;
using Tower.Server.Utilities.Pages;

namespace Tower.Server.Utilities.Cache;

/// <summary>Posts to the Discord channel behind the cache webhook. Without a webhook configured it does nothing.</summary>
public class DiscordClient(HttpClient http, IConfiguration configuration, ILogger<DiscordClient> logger)
{
    /// <summary>Discord rejects a message longer than this.</summary>
    public const int MaxMessageLength = 2000;

    /// <summary>The message flag that stops Discord unfurling its links into previews.</summary>
    private const int SuppressEmbeds = 4;

    private readonly string? _webhook = configuration["Discord:CacheWebhook"];

    public bool IsConfigured
    {
        get { return !string.IsNullOrWhiteSpace(_webhook); }
    }

    /// <summary>The user as a link to their page, or just their ID while they have no username to show it under.</summary>
    public static string Describe(CurrentUser user)
    {
        return user.Username is null ? $"User #{user.Id}" : $"[{user.Username}]({ClientPageRenderer.SiteUrl}/users/{user.Id})";
    }

    public async Task PostAsync(string content, CancellationToken cancellationToken)
    {
        if (!IsConfigured)
        {
            return;
        }

        using HttpResponseMessage response = await http.PostAsJsonAsync(
            _webhook,
            new { content, flags = SuppressEmbeds, allowed_mentions = new { parse = Array.Empty<string>() } },
            cancellationToken);
        response.EnsureSuccessStatusCode();
    }

    /// <summary>For a message about something that already happened: Discord being down mustn't undo it, so a failure is only logged.</summary>
    public async Task NotifyAsync(string content, CancellationToken cancellationToken)
    {
        try
        {
            await PostAsync(content, cancellationToken);
        }
        catch (Exception exception) when (exception is HttpRequestException or TaskCanceledException)
        {
            logger.LogWarning(exception, "Couldn't post to Discord.");
        }
    }
}
