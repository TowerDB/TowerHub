using System.ComponentModel.DataAnnotations;

namespace Tower.Server.Models.Requests;

/// <summary>What editing or publishing a guide sends: an <see cref="ArticleRequest"/> and its thumbnail.</summary>
public record GuideEditRequest : ArticleRequest
{
    public const int MaxThumbnailLength = 40;
    public const string ThumbnailRule = "A thumbnail is one of the site's images.";
    /// <summary>A key like eternal/dahla or artwork/concept-art-5. The client decides which exist, and shows the fallback for one it doesn't know.</summary>
    public const string ThumbnailPattern = "^[a-z0-9]+(-[a-z0-9]+)*(/[a-z0-9]+(-[a-z0-9]+)*)?$";

    /// <summary>The key of the image the guide's card shows. Left out for the fallback image.</summary>
    [StringLength(MaxThumbnailLength, ErrorMessage = ThumbnailRule)]
    [RegularExpression(ThumbnailPattern, ErrorMessage = ThumbnailRule)]
    public string? Thumbnail { get; init; }
}
