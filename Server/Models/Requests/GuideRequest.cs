using System.ComponentModel.DataAnnotations;
using Tower.Server.Enums;

namespace Tower.Server.Models.Requests;

/// <summary>A guide to publish. Its category never changes, so editing it sends only an <see cref="ArticleRequest"/>.</summary>
public record GuideRequest : ArticleRequest
{
    public const string CategoryRule = "A guide needs a category.";

    // Nullable so that leaving it out is an error, rather than the enum's first value.
    [Required(ErrorMessage = CategoryRule)]
    public GuideCategory? Category { get; init; }
}
