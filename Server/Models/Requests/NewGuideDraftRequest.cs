using System.ComponentModel.DataAnnotations;
using Tower.Server.Enums;

namespace Tower.Server.Models.Requests;

/// <summary>A draft to start. Like a published guide's, its category never changes.</summary>
public record NewGuideDraftRequest : GuideDraftRequest
{
    // Nullable so that leaving it out is an error, rather than the enum's first value.
    [Required(ErrorMessage = GuideRequest.CategoryRule)]
    public GuideCategory? Category { get; init; }

    /// <summary>The key of the client's template the guide is written in.</summary>
    [Required(ErrorMessage = GuideRequest.TemplateRule)]
    [StringLength(GuideRequest.MaxTemplateLength, ErrorMessage = GuideRequest.TemplateRule)]
    [RegularExpression(GuideRequest.TemplatePattern, ErrorMessage = GuideRequest.TemplateRule)]
    public string? Template { get; init; }
}
