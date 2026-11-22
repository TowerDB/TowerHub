namespace Tower.Server.Models.Entities;

/// <summary>A badge a user has earned.</summary>
public class UserBadge
{
    public int UserId { get; set; }
    public int BadgeId { get; set; }
    public Badge Badge { get; set; } = null!;
}
