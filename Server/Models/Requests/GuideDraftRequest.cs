using System.ComponentModel.DataAnnotations;

namespace Tower.Server.Models.Requests;

/// <summary>
/// What a draft holds so far. It needs a title to be found by, and a body because that's how a guide shows which template it
/// was started in. The summary can wait.
/// </summary>
public record GuideDraftRequest
{
    [Required(ErrorMessage = ArticleRequest.TitleRule)]
    [StringLength(ArticleRequest.MaxTitleLength, ErrorMessage = ArticleRequest.TitleRule)]
    public string Title { get; init; } = "";

    // Nullable, as MVC treats a non-nullable string as required.
    [StringLength(ArticleRequest.MaxSummaryLength, ErrorMessage = ArticleRequest.SummaryRule)]
    public string? Summary { get; init; }

    /// <summary>Markdown.</summary>
    [Required(ErrorMessage = ArticleRequest.BodyRule)]
    [StringLength(ArticleRequest.MaxBodyLength, ErrorMessage = ArticleRequest.BodyRule)]
    public string Body { get; init; } = "";

    /// <summary>The key of the image the guide's card shows. Left out for the fallback image.</summary>
    [StringLength(GuideEditRequest.MaxThumbnailLength, ErrorMessage = GuideEditRequest.ThumbnailRule)]
    [RegularExpression(GuideEditRequest.ThumbnailPattern, ErrorMessage = GuideEditRequest.ThumbnailRule)]
    public string? Thumbnail { get; init; }
}
