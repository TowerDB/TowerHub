using System.Net;
using System.Net.Http.Json;

namespace Tower.Server.Tests;

/// <summary>
/// Stands in for Discord's side of a sign-in: it swaps any code for a token, and answers /users/@me with the account a
/// test gives it.
/// </summary>
public class FakeDiscord
{
    public const long RavahId = 80351110224678912;
    public const string RavahAvatarUrl = "https://cdn.discordapp.com/avatars/80351110224678912/8342729096ea3675442027381ff50dfe.png?size=256";

    /// <summary>Who signs in.</summary>
    public long UserId { get; set; } = RavahId;
    /// <summary>Null for an account with no avatar of its own.</summary>
    public string? AvatarHash { get; set; } = "8342729096ea3675442027381ff50dfe";

    private class Handler(FakeDiscord discord) : HttpMessageHandler
    {
        protected override Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancellationToken)
        {
            // Discord's own field names, with the ones the sign-in doesn't read.
            object body = request.RequestUri!.AbsolutePath.EndsWith("/oauth2/token", StringComparison.Ordinal)
                ? new { access_token = "token", token_type = "Bearer", expires_in = 604800, scope = "identify" }
                : new { id = discord.UserId.ToString(), username = "ravah", discriminator = "0", global_name = "Ravah", avatar = discord.AvatarHash };
            return Task.FromResult(new HttpResponseMessage(HttpStatusCode.OK) { Content = JsonContent.Create(body) });
        }
    }

    public void Reset()
    {
        UserId = RavahId;
        AvatarHash = "8342729096ea3675442027381ff50dfe";
    }

    public HttpMessageHandler CreateHandler()
    {
        return new Handler(this);
    }
}
