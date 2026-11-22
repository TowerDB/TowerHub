namespace Tower.Server.Models.Requests;

/// <param name="BadgeId">The earned badge to show beside the user's name, or null to show none.</param>
public record SetBadgeRequest(int? BadgeId);
