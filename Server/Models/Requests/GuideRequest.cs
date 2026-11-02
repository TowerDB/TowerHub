using System.ComponentModel.DataAnnotations;
using Tower.Server.Enums;

namespace Tower.Server.Models.Requests;

/// <summary>A guide to publish. Its category never changes, so editing it sends only a <see cref="GuideEditRequest"/>.</summary>
public record GuideRequest : GuideEditRequest
{
    public const string CategoryRule = "A guide needs a category.";
    public const int MaxTemplateLength = 40;
    public const string TemplateRule = "A template is one of the site's guide templates.";
    /// <summary>A key like beginners or community-general. The client decides which exist, and opens a guide with one it no longer has in its category's last.</summary>
    public const string TemplatePattern = "^[a-z0-9]+(-[a-z0-9]+)*$";

    // Nullable so that leaving it out is an error, rather than the enum's first value.
    [Required(ErrorMessage = CategoryRule)]
    public GuideCategory? Category { get; init; }

    /// <summary>The key of the client's template the guide is written in.</summary>
    [Required(ErrorMessage = TemplateRule)]
    [StringLength(MaxTemplateLength, ErrorMessage = TemplateRule)]
    [RegularExpression(TemplatePattern, ErrorMessage = TemplateRule)]
    public string? Template { get; init; }
}
