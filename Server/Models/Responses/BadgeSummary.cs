namespace Tower.Server.Models.Responses;

/// <summary>A badge shown beside a user's name.</summary>
/// <param name="Id">The client draws the badge's icon by it.</param>
/// <param name="Description">Shown as a tooltip.</param>
public record BadgeSummary(int Id, string Name, string Description);
