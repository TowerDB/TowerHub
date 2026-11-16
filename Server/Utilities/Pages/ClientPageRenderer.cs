using System.Net;
using System.Text.RegularExpressions;
using Microsoft.Extensions.FileProviders;

namespace Tower.Server.Utilities.Pages;

/// <summary>
/// Serves the built client's index.html with a page's own title, description and image in its link preview tags, which
/// crawlers read without running the app. The tags are the ones already in index.html, so a page with nothing of its own
/// keeps its defaults.
/// </summary>
public class ClientPageRenderer(IWebHostEnvironment environment)
{
    /// <summary>The same domain as the client's canonical links, whichever domain the request came in on.</summary>
    public const string SiteUrl = "https://towerhub.io";
    private const string TitleSuffix = " — TowerHub";

    private string? _template;

    /// <summary>Null when the client isn't built, as in a build that serves only the API.</summary>
    public string? Render(PageHead head, string path)
    {
        _template ??= ReadTemplate();
        if (_template is null)
        {
            return null;
        }

        string canonicalPath = path.TrimEnd('/');
        string html = SetHomeOnly(_template, isHome: canonicalPath.Length == 0);
        html = SetContent(html, "og:url", $"{SiteUrl}{(canonicalPath.Length == 0 ? "/" : canonicalPath)}");
        if (head.Title is not null)
        {
            string title = head.Title + TitleSuffix;
            html = Regex.Replace(html, "<title>.*?</title>", _ => $"<title>{WebUtility.HtmlEncode(title)}</title>", RegexOptions.Singleline);
            html = SetContent(html, "og:title", title);
        }

        if (!string.IsNullOrWhiteSpace(head.Description))
        {
            html = SetContent(html, "og:description", head.Description);
        }

        // Only an address a crawler can fetch from anywhere.
        if (head.ImageUrl is not null && head.ImageUrl.StartsWith("https://", StringComparison.OrdinalIgnoreCase))
        {
            html = SetContent(html, "og:image", head.ImageUrl);
            html = SetContent(html, "twitter:image", head.ImageUrl);
            // The art's size isn't known, and the default's would be wrong for it.
            html = Regex.Replace(html, """<meta\s+property="og:image:(width|height)"[^>]*>\s*""", string.Empty);
        }

        return html;
    }

    private string? ReadTemplate()
    {
        IFileInfo file = environment.WebRootFileProvider.GetFileInfo("index.html");
        if (!file.Exists)
        {
            return null;
        }

        using StreamReader reader = new(file.CreateReadStream());
        return reader.ReadToEnd();
    }

    /// <summary>
    /// Keeps the tags marked data-home-only, such as the home banner's image preload, on the home page and drops them
    /// from every other page, which would fetch an image it doesn't show.
    /// </summary>
    private static string SetHomeOnly(string html, bool isHome)
    {
        return isHome
            ? html.Replace(" data-home-only", string.Empty)
            : Regex.Replace(html, """<link\b[^>]*\sdata-home-only\b[^>]*>\s*""", string.Empty);
    }

    private static string SetContent(string html, string key, string content)
    {
        Regex tag = new($"""(<meta\s+(?:property|name)="{Regex.Escape(key)}"\s+content=")[^"]*(")""");
        return tag.Replace(html, match => match.Groups[1].Value + WebUtility.HtmlEncode(content) + match.Groups[2].Value, 1);
    }
}
