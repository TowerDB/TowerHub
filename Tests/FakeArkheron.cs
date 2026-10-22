using System.Net;
using System.Net.Http.Headers;
using Tower.Server.Models.Arkheron;
using Tower.Server.Utilities.Cache;

namespace Tower.Server.Tests;

/// <summary>
/// Stands in for api.arkheron.net. While online it serves build 0.23.0, saved from the real API, which Database/Migrations/V2__Seed.sql
/// was generated from. While offline every request fails, as if the API were down.
/// </summary>
public class FakeArkheron
{
    private static readonly string Folder = Path.Combine(AppContext.BaseDirectory, "Fixtures", "Arkheron");

    public bool IsOnline { get; set; }
    /// <summary>How many requests reached it, online or not.</summary>
    public int Requests { get; private set; }

    public record Build(ArkheronIndex Index, ArkheronLocale Locale);

    // Serves items/index.json and items/en-US.json, ignoring query strings.
    private class Handler(FakeArkheron arkheron) : HttpMessageHandler
    {
        protected override async Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancellationToken)
        {
            arkheron.Requests++;
            string file = Path.Combine(Folder, Path.GetFileName(request.RequestUri!.AbsolutePath));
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

    /// <summary>The saved build, read the way the importer reads the live one.</summary>
    public static async Task<Build> LoadBuildAsync()
    {
        FakeArkheron arkheron = new FakeArkheron { IsOnline = true };
        ArkheronClient client = new ArkheronClient(new HttpClient(arkheron.CreateHandler()) { BaseAddress = new Uri("https://api.arkheron.net/") });
        ArkheronIndex index = await client.GetIndexAsync(CancellationToken.None);
        return new Build(index, await client.GetLocaleAsync(index.Version, CancellationToken.None));
    }

    public HttpMessageHandler CreateHandler()
    {
        return new Handler(this);
    }
}
