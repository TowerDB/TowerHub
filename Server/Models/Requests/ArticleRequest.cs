using System.ComponentModel.DataAnnotations;

namespace Tower.Server.Models.Requests;

// Not positional: MVC validates a positional record by its own constructor's parameters, which a derived record doesn't repeat.
/// <summary>
/// The title, summary and Markdown body that guides and TowerHub's own news share. The server trims each field before saving
/// it.
/// </summary>
public record ArticleRequest
{
    /// <summary>The client's article form caps the title at the same length.</summary>
    public const int MaxTitleLength = 60;
    /// <summary>The client's article form caps the summary at the same length.</summary>
    public const int MaxSummaryLength = 300;
    public const string TitleRule = "A title is 1 to 60 characters.";
    public const string SummaryRule = "A summary is 1 to 300 characters.";

    // Required also turns away a field that's only whitespace.
    [Required(ErrorMessage = TitleRule)]
    [StringLength(MaxTitleLength, ErrorMessage = TitleRule)]
    public string Title { get; init; } = "";

    [Required(ErrorMessage = SummaryRule)]
    [StringLength(MaxSummaryLength, ErrorMessage = SummaryRule)]
    public string Summary { get; init; } = "";

    /// <summary>Markdown.</summary>
    [Required(ErrorMessage = "The body can't be empty.")]
    public string Body { get; init; } = "";
}
