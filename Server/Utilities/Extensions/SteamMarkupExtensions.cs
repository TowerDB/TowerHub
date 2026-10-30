using System.Text;
using System.Text.RegularExpressions;

namespace Tower.Server.Utilities.Extensions;

/// <summary>
/// Turns the BBCode that Steam announcements are written in into the Markdown that MarkdownBody renders, and into a
/// plain-text summary. A bracketed word that isn't a tag, such as [Passive] in patch notes, stays as text.
/// </summary>
public static partial class SteamMarkupExtensions
{
    // Where Steam's {STEAM_CLAN_IMAGE} placeholder in an image's address points.
    private const string ClanImagePlaceholder = "{STEAM_CLAN_IMAGE}";
    public const string ClanImages = "https://clan.akamai.steamstatic.com/images";

    private static readonly HashSet<string> InlineTags = ["b", "i", "u", "s", "strike", "spoiler", "url", "dynamiclink", "img"];
    private static readonly HashSet<string> BlockTags = ["p", "h1", "h2", "h3", "h4", "h5", "h6", "list", "olist", "*", "quote", "code", "hr", "table", "tr", "th", "td", "previewyoutube"];
    // Left out of the summary, because they read badly run into the sentences around them.
    private static readonly HashSet<string> SummarySkips = ["h1", "h2", "h3", "h4", "h5", "h6", "table", "code", "img", "previewyoutube", "dynamiclink"];

    /// <summary>A tag and what's inside it, or a run of text.</summary>
    private class Node(string? tag, string text = "")
    {
        /// <summary>Null for a run of text, and empty for the root.</summary>
        public string? Tag { get; } = tag;
        public string Text { get; } = text;
        /// <summary>What follows the tag's =, such as a link's address in [url="..."].</summary>
        public string? Value { get; set; }
        public Dictionary<string, string> Attributes { get; } = [];
        public List<Node> Children { get; } = [];
    }

    public static string ToMarkdown(this string bbcode)
    {
        List<string> blocks = [];
        WriteBlocks(Parse(bbcode).Children, blocks);
        return string.Join("\n\n", blocks);
    }

    /// <summary>The text a reader meets first, cut at a word to at most maxLength characters.</summary>
    public static string ToSummary(this string bbcode, int maxLength)
    {
        StringBuilder text = new();
        AppendSummaryText(Parse(bbcode), text);
        string summary = Whitespace().Replace(text.ToString(), " ").Trim();
        if (summary.Length <= maxLength)
        {
            return summary;
        }

        // One character is left for the ellipsis.
        string cut = summary[..(maxLength - 1)];
        int lastSpace = cut.LastIndexOf(' ');
        if (lastSpace > 0)
        {
            cut = cut[..lastSpace];
        }

        return $"{cut.TrimEnd(',', ';', ':', '-', '–', '—', ' ')}…";
    }

    private static Node Parse(string bbcode)
    {
        Node root = new("");
        // The tags that are still open, innermost last.
        List<Node> openTags = [root];
        int position = 0;
        foreach (Match match in BBCodeTag().Matches(bbcode))
        {
            string name = match.Groups[2].Value.ToLowerInvariant();
            // Anything else in brackets stays as text, as does a tag escaped as \[b], so it's left for the text that follows it.
            bool isEscaped = match.Index > 0 && bbcode[match.Index - 1] == '\\';
            if (isEscaped || (!InlineTags.Contains(name) && !BlockTags.Contains(name)))
            {
                continue;
            }

            AddText(openTags[^1], bbcode[position..match.Index]);
            position = match.Index + match.Length;
            if (match.Groups[1].Value == "/")
            {
                CloseTag(openTags, name);
            }
            else
            {
                OpenTag(openTags, name, match.Groups[3].Value);
            }
        }

        AddText(openTags[^1], bbcode[position..]);
        return root;
    }

    private static void OpenTag(List<Node> openTags, string name, string rest)
    {
        Node node = new(name == "strike" ? "s" : name);
        string attributes = rest.Replace(ClanImagePlaceholder, ClanImages);
        if (attributes.StartsWith('='))
        {
            node.Value = attributes[1..].Trim().Trim('"', '\'');
        }

        foreach (Match attribute in TagAttribute().Matches(attributes))
        {
            node.Attributes[attribute.Groups[1].Value.ToLowerInvariant()] = attribute.Groups[2].Value;
        }

        // A list item ends where the next one starts, whether or not it was closed.
        if (name == "*")
        {
            int list = openTags.FindLastIndex(parent => parent.Tag is "list" or "olist");
            if (list >= 0)
            {
                openTags.RemoveRange(list + 1, openTags.Count - list - 1);
            }
        }

        openTags[^1].Children.Add(node);
        // A rule has nothing inside it, so its [/hr] closes nothing and is dropped.
        if (name != "hr")
        {
            openTags.Add(node);
        }
    }

    // Closes the innermost open tag of that name, with any left open inside it. A closing tag with nothing to close is dropped.
    private static void CloseTag(List<Node> openTags, string name)
    {
        string tag = name == "strike" ? "s" : name;
        int index = openTags.FindLastIndex(node => node.Tag == tag);
        if (index > 0)
        {
            openTags.RemoveRange(index, openTags.Count - index);
        }
    }

    // Steam writes a bracket that isn't a tag as \[.
    private static void AddText(Node parent, string text)
    {
        if (text.Length > 0)
        {
            parent.Children.Add(new Node(null, text.Replace("\\[", "[").Replace("\\]", "]")));
        }
    }

    // Runs of text and inline tags between blocks become paragraphs.
    private static void WriteBlocks(IEnumerable<Node> nodes, List<string> blocks)
    {
        List<Node> inline = [];
        foreach (Node node in nodes)
        {
            if (node.Tag is not null && BlockTags.Contains(node.Tag))
            {
                AddParagraph(blocks, WriteInlineMarkdown(inline, isHeading: false));
                inline.Clear();
                WriteBlock(node, blocks);
            }
            else
            {
                inline.Add(node);
            }
        }

        AddParagraph(blocks, WriteInlineMarkdown(inline, isHeading: false));
    }

    private static void WriteBlock(Node node, List<string> blocks)
    {
        switch (node.Tag)
        {
            case "h1" or "h2" or "h3" or "h4" or "h5" or "h6":
                string heading = ToLine(WriteInlineMarkdown(node.Children, isHeading: true));
                if (heading.Length > 0)
                {
                    blocks.Add($"{new string('#', node.Tag[1] - '0')} {EscapeLineStart(heading)}");
                }
                break;
            case "list" or "olist":
                WriteList(node, blocks);
                break;
            case "quote":
                List<string> quoted = [];
                WriteBlocks(node.Children, quoted);
                if (quoted.Count > 0)
                {
                    blocks.Add(string.Join("\n>\n", quoted.Select(block => $"> {block.Replace("\n", "\n> ")}")));
                }

                break;
            case "code":
                string code = RawText(node).Replace("\r\n", "\n").Trim('\n');
                if (code.Length > 0)
                {
                    blocks.Add($"```\n{code}\n```");
                }

                break;
            case "hr":
                blocks.Add("---");
                break;
            case "table":
                WriteTable(node, blocks);
                break;
            case "previewyoutube":
                // [previewyoutube="id;full"], where full is how wide Steam draws it.
                string video = (node.Value ?? "").Split(';')[0].Trim();
                if (video.Length > 0)
                {
                    blocks.Add($"[Watch on YouTube](https://www.youtube.com/watch?v={Uri.EscapeDataString(video)})");
                }

                break;
            default:
                WriteBlocks(node.Children, blocks);
                break;
        }
    }

    private static void WriteList(Node list, List<string> blocks)
    {
        List<string> items = [];
        foreach (Node child in list.Children)
        {
            List<string> content = [];
            WriteBlocks(child.Tag == "*" ? child.Children : [child], content);
            if (content.Count == 0)
            {
                continue;
            }

            string marker = list.Tag == "olist" ? $"{items.Count + 1}. " : "- ";
            // Line breaks rather than blank lines between an item's blocks keep the list tight, and the indent keeps
            // each line, a nested list's included, inside the item.
            items.Add(marker + string.Join("\n", content).Replace("\n", "\n" + new string(' ', marker.Length)));
        }

        if (items.Count > 0)
        {
            blocks.Add(string.Join("\n", items));
        }
    }

    // Markdown tables need a header row, and Steam's bold their first row instead, so it becomes the header.
    private static void WriteTable(Node table, List<string> blocks)
    {
        List<List<string>> rows = table.Children
            .Where(row => row.Tag == "tr")
            .Select((row, index) => row.Children
                .Where(cell => cell.Tag is "td" or "th")
                .Select(cell => ToLine(WriteInlineMarkdown(cell.Children, isHeading: index == 0)))
                .ToList())
            .Where(cells => cells.Count > 0)
            .ToList();
        if (rows.Count == 0)
        {
            return;
        }

        int columns = rows.Max(cells => cells.Count);
        List<string> lines = rows.Select(cells => $"| {string.Join(" | ", cells.Concat(Enumerable.Repeat("", columns - cells.Count)))} |").ToList();
        lines.Insert(1, $"| {string.Join(" | ", Enumerable.Repeat("---", columns))} |");
        blocks.Add(string.Join("\n", lines));
    }

    // Each line break Steam kept stays one, which MarkdownBody shows as a line break.
    private static void AddParagraph(List<string> blocks, string markdown)
    {
        List<string> lines = markdown.Split('\n')
            .Select(line => EscapeLineStart(Spaces().Replace(line, " ").Trim()))
            .Where(line => line.Length > 0)
            .ToList();
        if (lines.Count > 0)
        {
            blocks.Add(string.Join("\n", lines));
        }
    }

    // Markers side by side run together, so [b]a[/b][b]b[/b] would make **a****b**. Neighbours with the same tag become one.
    private static string WriteInlineMarkdown(IEnumerable<Node> nodes, bool isHeading)
    {
        List<Node> merged = [];
        foreach (Node node in nodes)
        {
            if (node.Tag is "b" or "i" or "s" && merged.Count > 0 && merged[^1].Tag == node.Tag)
            {
                Node combined = new(node.Tag);
                combined.Children.AddRange(merged[^1].Children);
                combined.Children.AddRange(node.Children);
                merged[^1] = combined;
            }
            else
            {
                merged.Add(node);
            }
        }

        return string.Concat(merged.Select(node => WriteInlineNode(node, isHeading)));
    }

    // A heading is bold already, so the [b] Steam wraps nearly every heading in is dropped.
    private static string WriteInlineNode(Node node, bool isHeading)
    {
        if (node.Tag is null)
        {
            return EscapeText(node.Text);
        }

        string inner = WriteInlineMarkdown(node.Children, isHeading);
        switch (node.Tag)
        {
            case "b":
                return isHeading ? inner : Emphasize(inner, "**");
            // Underscores rather than asterisks, so italics straight after bold, which Steam has often, don't run into its **.
            case "i":
                return Emphasize(inner, "_");
            case "s":
                return Emphasize(inner, "~~");
            // [url]address[/url] shows its address. A link with no text shows nothing on Steam, so it's dropped.
            case "url" when node.Value is null:
                string address = StripLinkFilter(RawText(node).Trim());
                return address.Length == 0 ? "" : $"[{EscapeText(address)}]({ToDestination(address)})";
            case "url":
                string text = ToLine(inner);
                string href = StripLinkFilter(node.Value ?? "");
                if (text.Length == 0 || href.Length == 0)
                {
                    return inner;
                }

                // Like emphasis, spaces Steam leaves inside the link stay outside it, or the text runs into its neighbours.
                string before = char.IsWhiteSpace(inner[0]) ? " " : "";
                string after = char.IsWhiteSpace(inner[^1]) ? " " : "";
                return $"{before}[{text}]({ToDestination(href)}){after}";
            case "dynamiclink":
                string link = StripLinkFilter(node.Attributes.GetValueOrDefault("href") ?? "");
                return link.Length == 0 ? "" : $"[{EscapeText(link)}]({ToDestination(link)})";
            case "img":
                string source = node.Attributes.GetValueOrDefault("src") ?? node.Value ?? RawText(node).Trim();
                string alt = node.Attributes.GetValueOrDefault("alt") ?? "";
                return source.Length == 0 ? "" : $"![{EscapeText(alt)}]({ToDestination(source.Replace(ClanImagePlaceholder, ClanImages))})";
            case "hr" or "previewyoutube":
                return "";
            default:
                // A block met inside a line, such as a paragraph in a table cell, ends with a line break.
                return BlockTags.Contains(node.Tag) ? $"{inner}\n" : inner;
        }
    }

    // Markdown's emphasis doesn't close after a space, so the spaces Steam leaves inside a [b] move outside it.
    private static string Emphasize(string inner, string marker)
    {
        string core = inner.Trim();
        if (core.Length == 0)
        {
            return inner;
        }

        int start = inner.Length - inner.TrimStart().Length;
        int end = inner.TrimEnd().Length;
        return $"{inner[..start]}{marker}{core}{marker}{inner[end..]}";
    }

    private static string EscapeText(string text)
    {
        string spaced = LineBreak().Replace(text.Replace(' ', ' '), "\n");
        return MarkdownCharacter().Replace(spaced, @"\$0");
    }

    // Text that would start a heading, list, quote or rule at the start of a line.
    private static string EscapeLineStart(string line)
    {
        if (line.Length > 0 && "#-+=".Contains(line[0]))
        {
            return $"\\{line}";
        }

        Match number = OrderedListNumber().Match(line);
        return number.Success ? line.Insert(number.Length, "\\") : line;
    }

    private static string ToLine(string markdown)
    {
        return Spaces().Replace(markdown.Replace('\n', ' '), " ").Trim();
    }

    // Steam sends outbound links through steamcommunity.com/linkfilter/?u=<address>, which shows a warning page first.
    private static string StripLinkFilter(string url)
    {
        Match match = LinkFilter().Match(url);
        return match.Success ? Uri.UnescapeDataString(match.Groups[1].Value) : url;
    }

    private static string ToDestination(string url)
    {
        return url.Contains(' ') || url.Contains('(') || url.Contains(')') ? $"<{url.Replace("<", "").Replace(">", "")}>" : url;
    }

    private static string RawText(Node node)
    {
        return node.Tag is null ? node.Text : string.Concat(node.Children.Select(RawText));
    }

    private static void AppendSummaryText(Node node, StringBuilder text)
    {
        if (node.Tag is null)
        {
            text.Append(node.Text);
        }
        else if (!SummarySkips.Contains(node.Tag))
        {
            // Spaces keep the end of one block from running into the start of the next.
            bool isBlock = BlockTags.Contains(node.Tag);
            if (isBlock)
            {
                text.Append(' ');
            }

            foreach (Node child in node.Children)
            {
                AppendSummaryText(child, text);
            }

            if (isBlock)
            {
                text.Append(' ');
            }
        }
    }

    /// <summary>Matches an opening or closing tag, such as [b], [/list], [*], [url="..."] or [img src="..."]: its slash, name and the rest.</summary>
    [GeneratedRegex(@"\[(/?)(\*|[a-z][a-z0-9]*)((?:=|\s)[^\[\]]*)?\]", RegexOptions.IgnoreCase)]
    private static partial Regex BBCodeTag();

    /// <summary>Matches a name="value" attribute in a tag.</summary>
    [GeneratedRegex(@"([a-z]+)=""([^""]*)""", RegexOptions.IgnoreCase)]
    private static partial Regex TagAttribute();

    /// <summary>Matches a link through Steam's link filter: its escaped destination is the u or url parameter.</summary>
    [GeneratedRegex(@"^https?://(?:www\.)?steamcommunity\.com/linkfilter/?\?(?:[^#]*&)?(?:u|url)=([^&#]+)", RegexOptions.IgnoreCase)]
    private static partial Regex LinkFilter();

    [GeneratedRegex(@"\s+")]
    private static partial Regex Whitespace();

    /// <summary>Matches a line break with any whitespace around it, which becomes a single line break.</summary>
    [GeneratedRegex(@"\s*\n\s*")]
    private static partial Regex LineBreak();

    /// <summary>Matches spaces and tabs within a line, which become one space.</summary>
    [GeneratedRegex(@"[ \t]+")]
    private static partial Regex Spaces();

    /// <summary>Matches the characters that mean something anywhere in a line of Markdown, which text escapes.</summary>
    [GeneratedRegex(@"[\\`*_\[\]<>~|]")]
    private static partial Regex MarkdownCharacter();

    /// <summary>Matches the number of a line that would start an ordered list, such as the 1 in "1. ".</summary>
    [GeneratedRegex(@"^\d{1,9}(?=[.)](\s|$))")]
    private static partial Regex OrderedListNumber();
}
