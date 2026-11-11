using Tower.Server.Enums;

namespace Tower.Server.Models.Entities;

/// <summary>Someone who has signed in through Discord, or one of TowerHub's own accounts that publish news.</summary>
public class User
{
    public int Id { get; set; }
    public long DiscordId { get; set; }
    /// <summary>Unique regardless of case. Null until the user chooses one, and never changed after.</summary>
    public string? Username { get; set; }
    /// <summary>Refreshed at each sign-in. Null for TowerHub's own accounts.</summary>
    public string? AvatarUrl { get; set; }
    public Role UserRole { get; set; }
    public bool IsBanned { get; set; }
}
