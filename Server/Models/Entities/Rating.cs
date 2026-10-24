namespace Tower.Server.Models.Entities;

/// <summary>The columns every ratings table shares. Each target has its own table, so this is not mapped itself.</summary>
public abstract class Rating
{
    public int UserId { get; set; }
    /// <summary>1 to 5.</summary>
    public short Value { get; set; }
    /// <summary>When the rating was last set, so changing it moves this forward.</summary>
    public DateTimeOffset RatedAt { get; set; }

    public User User { get; set; } = null!;
}
