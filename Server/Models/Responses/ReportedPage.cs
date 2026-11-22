namespace Tower.Server.Models.Responses;

/// <summary>A reported guide or build, which has an address of its own.</summary>
public record ReportedPage : ReportedContent
{
    public required string Slug { get; init; }
}
