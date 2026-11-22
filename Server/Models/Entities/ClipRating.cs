namespace Tower.Server.Models.Entities;

/// <summary>A user's final say on a clip. Only likes count toward winning.</summary>
public class ClipRating
{
    public int ClipId { get; set; }
    public int UserId { get; set; }
    public bool IsLiked { get; set; }
    public DateTimeOffset RatedAt { get; set; }

    public Clip Clip { get; set; } = null!;
    public User User { get; set; } = null!;
}
