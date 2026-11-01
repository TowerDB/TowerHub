namespace Tower.Server.Models.Guides;

/// <summary>A guide's or draft's title, summary, Markdown body and thumbnail, trimmed.</summary>
public record GuideContents
{
    public GuideContents(string title, string? summary, string body, string? thumbnail)
    {
        Title = title.Trim();
        Summary = summary?.Trim() ?? "";
        Body = body.Trim();
        Thumbnail = string.IsNullOrWhiteSpace(thumbnail) ? null : thumbnail.Trim();
    }

    public string Title { get; }
    public string Summary { get; }
    public string Body { get; }
    /// <summary>Null for the fallback image.</summary>
    public string? Thumbnail { get; }
}
