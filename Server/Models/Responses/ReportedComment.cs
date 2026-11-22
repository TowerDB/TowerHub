namespace Tower.Server.Models.Responses;

/// <summary>A reported comment.</summary>
public record ReportedComment : ReportedContent
{
    /// <summary>The Id of the article, guide or build it's on, which the comments API takes.</summary>
    public required int CommentTargetId { get; init; }
}
