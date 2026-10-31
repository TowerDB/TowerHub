using System.Text.RegularExpressions;

namespace Tower.Server.Utilities;

/// <summary>
/// Finds images, embeds and links off this site, which only creators and admins put in builds and community guides. It reads the
/// raw text, as a parser here could disagree with the client's about what's a link, and finds too much rather than too little:
/// a URL in a code span counts. The client's findRichMarkdown uses the same pattern, to say why before the API refuses.
/// </summary>
public static partial class RichMarkdown
{
    public static bool IsIn(string markdown)
    {
        // Markdown's escapes hide nothing: http\://example.com still renders as a link.
        return Pattern().IsMatch(DestinationGap().Replace(markdown.Replace("\\", ""), "$1"));
    }

    /// <summary>
    /// http, https and mailto are all the client's resolveLink lets off this site, however the rest is written, as in https:example.com,
    /// along with a link to a web address with no protocol: [x](example.com). www. and email addresses link by themselves, and a
    /// character reference can write any of these: http&amp;#58;//example.com.
    /// </summary>
    [GeneratedRegex(@"!\[|https?:|mailto:|(?<![a-z0-9])www\.|[a-z0-9._+-]@[a-z0-9_-]+\.[a-z0-9_-]|@(?:item|build):|\](?:\(|:)<?(?:[a-z0-9-]+\.)+[a-z]|&#?[a-z0-9]+;", RegexOptions.IgnoreCase | RegexOptions.CultureInvariant)]
    private static partial Regex Pattern();

    /// <summary>A link's destination can start on a later line, even of a quote.</summary>
    [GeneratedRegex(@"(\]\(|\]:)[\s>]+")]
    private static partial Regex DestinationGap();
}
