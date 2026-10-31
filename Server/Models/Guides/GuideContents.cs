namespace Tower.Server.Models.Guides;

/// <summary>A guide's or draft's title, summary and Markdown body, trimmed.</summary>
public record GuideContents
{
    public GuideContents(string title, string? summary, string body)
    {
        Title = title.Trim();
        Summary = summary?.Trim() ?? "";
        Body = body.Trim();
    }

    public string Title { get; }
    public string Summary { get; }
    public string Body { get; }
}
