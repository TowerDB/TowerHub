namespace Tower.Server.Models.Requests;

/// <summary>A guide to publish, or a guide's new contents.</summary>
public record GuideRequest : ArticleRequest
{
    /// <summary>Null for a general guide.</summary>
    public string? EternalSlug { get; init; }
}
