namespace Tower.Server.Models.Responses;

/// <summary>A user as anyone sees them, on their page.</summary>
/// <param name="AvatarUrl">On Steam's image servers. Null when the Steam profile couldn't be read.</param>
public record UserProfile(int Id, string Username, string? AvatarUrl);
