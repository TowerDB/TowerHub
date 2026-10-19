namespace Tower.Server.Models.Responses;

/// <summary>An eternal as of the latest patch, as listed on the eternals page.</summary>
/// <param name="IsActive">In rotation.</param>
public record EternalSummary(string Slug, string Name, string Title, bool IsActive);
