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
    /// <summary>The client's article form caps the body at the same length, and a guide template's sections add up to less.</summary>
    public const int MaxBodyLength = 20000;
    public const string TitleRule = "A title is 1 to 60 characters.";
    public const string SummaryRule = "A summary is 1 to 300 characters.";
    public const string BodyRule = "A body is 1 to 20000 characters.";

    // Required also turns away a field that's only whitespace.
    [Required(ErrorMessage = TitleRule)]
    [StringLength(MaxTitleLength, ErrorMessage = TitleRule)]
    public string Title { get; init; } = "";

    [Required(ErrorMessage = SummaryRule)]
    [StringLength(MaxSummaryLength, ErrorMessage = SummaryRule)]
    public string Summary { get; init; } = "";

    /// <summary>Markdown.</summary>
    [Required(ErrorMessage = BodyRule)]
    [StringLength(MaxBodyLength, ErrorMessage = BodyRule)]
    public string Body { get; init; } = "";
}
