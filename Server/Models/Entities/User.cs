using Tower.Server.Enums;

namespace Tower.Server.Models.Entities;

/// <summary>Someone who has signed in through Discord, or one of TowerHub's own accounts that publish news.</summary>
public class User
{
    public int Id { get; set; }
    /// <summary>
    /// Null for a user from when sign-in was Steam's, until it's set by hand. The table's SteamId isn't mapped, as nothing
    /// reads it and it goes once they all have one.
    /// </summary>
    public long? DiscordId { get; set; }
    /// <summary>Unique regardless of case. Null until the user chooses one, and never changed after.</summary>
    public string? Username { get; set; }
    /// <summary>Refreshed at each sign-in. Null for TowerHub's own accounts.</summary>
    public string? AvatarUrl { get; set; }
    public Role UserRole { get; set; }
    public bool IsBanned { get; set; }
}
