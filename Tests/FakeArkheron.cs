using System.Net;
using System.Net.Http.Headers;
using Tower.Server.Models.Arkheron;
using Tower.Server.Utilities.Cache;

namespace Tower.Server.Tests;

/// <summary>
/// Stands in for api.arkheron.net. While online it serves build 0.23.0, which Database/Migrations/V2__Seed.sql was generated from
/// (saved from the real API, then given the new format's fields), unless <see cref="Fixture"/> names another build.
/// While offline every request fails, as if the API were down.
/// </summary>
public class FakeArkheron
{
    private static readonly string Folder = Path.Combine(AppContext.BaseDirectory, "Fixtures", "Arkheron");

    /// <summary>The next build, as the API's developers revised it after the first round of feedback.</summary>
    public const string NextBuild = "1.0.0";

    public bool IsOnline { get; set; }
    /// <summary>The folder of Fixtures/Arkheron to serve, or empty for 0.23.0.</summary>
    public string Fixture { get; set; } = "";
    /// <summary>How many requests reached it, online or not.</summary>
    public int Requests { get; private set; }

    public record Build(ArkheronIndex Index, ArkheronLocale Locale);

    // Serves items/index.json and items/en-US.json, ignoring query strings.
    private class Handler(FakeArkheron arkheron) : HttpMessageHandler
    {
        protected override async Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancellationToken)
        {
            arkheron.Requests++;
            string file = Path.Combine(Folder, arkheron.Fixture, Path.GetFileName(request.RequestUri!.AbsolutePath));
            if (!arkheron.IsOnline)
            {
                return new HttpResponseMessage(HttpStatusCode.ServiceUnavailable);
            }
            else if (!File.Exists(file))
            {
                return new HttpResponseMessage(HttpStatusCode.NotFound);
            }

            ByteArrayContent content = new ByteArrayContent(await File.ReadAllBytesAsync(file, cancellationToken));
            content.Headers.ContentType = new MediaTypeHeaderValue("application/json");
            return new HttpResponseMessage(HttpStatusCode.OK) { Content = content };
        }
    }

    /// <summary>A saved build, 0.23.0 unless a fixture is named, read the way the importer reads the live one.</summary>
    public static async Task<Build> LoadBuildAsync(string fixture = "")
    {
        FakeArkheron arkheron = new FakeArkheron { IsOnline = true, Fixture = fixture };
        ArkheronClient client = new ArkheronClient(new HttpClient(arkheron.CreateHandler()) { BaseAddress = new Uri("https://api.arkheron.net/") });
        ArkheronIndex index = await client.GetIndexAsync(CancellationToken.None);
        return new Build(index, await client.GetLocaleAsync(index.Version, CancellationToken.None));
    }

    public HttpMessageHandler CreateHandler()
    {
        return new Handler(this);
    }
}
