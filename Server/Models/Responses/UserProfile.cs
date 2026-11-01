using Tower.Server.Enums;

namespace Tower.Server.Models.Responses;

/// <summary>A user as anyone sees them, on their page.</summary>
/// <param name="AvatarUrl">On Steam's image servers. Null when the Steam profile couldn't be read.</param>
/// <param name="IsBanned">Whether the user is banned, which anyone sees.</param>
/// <param name="CanBan">Whether the signed-in user can ban this user, who isn't banned yet.</param>
public record UserProfile(int Id, string Username, Role Role, string? AvatarUrl, bool IsBanned, bool CanBan);
