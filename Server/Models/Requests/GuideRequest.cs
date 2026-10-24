using System.ComponentModel.DataAnnotations;

namespace Tower.Server.Models.Requests;

/// <summary>A guide to publish, or a guide's new contents. The server trims each field before saving it.</summary>
/// <param name="Body">Markdown.</param>
/// <param name="EternalSlug">Null for a general guide.</param>
public record GuideRequest(
    // Required also turns away a field that's only whitespace.
    [Required(ErrorMessage = GuideRequest.TitleRule)]
    [StringLength(GuideRequest.MaxTitleLength, ErrorMessage = GuideRequest.TitleRule)]
    string Title,
    [Required(ErrorMessage = GuideRequest.SummaryRule)]
    [StringLength(GuideRequest.MaxSummaryLength, ErrorMessage = GuideRequest.SummaryRule)]
    string Summary,
    [Required(ErrorMessage = "A guide needs a body.")]
    string Body,
    string? EternalSlug)
{
    /// <summary>The client's guide editor caps the title at the same length.</summary>
    public const int MaxTitleLength = 120;
    /// <summary>The client's guide editor caps the summary at the same length.</summary>
    public const int MaxSummaryLength = 300;
    public const string TitleRule = "A title is 1 to 120 characters.";
    public const string SummaryRule = "A summary is 1 to 300 characters.";
}
