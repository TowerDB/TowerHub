using Tower.Server.Enums;

namespace Tower.Server.Models.Entities;

/// <summary>A clip submitted for Clip of the Week. It's voted on the week after <see cref="Week"/>.</summary>
public class Clip
{
    public int Id { get; set; }
    public int SubmitterId { get; set; }
    public required string Title { get; set; }
    public ClipPlatform Platform { get; set; }
    /// <summary>The platform's id for the video. No two clips share a platform and video.</summary>
    public required string VideoId { get; set; }
    /// <summary>The Monday that starts the week it was submitted in.</summary>
    public DateOnly Week { get; set; }

    public User Submitter { get; set; } = null!;
    public List<ClipRating> Ratings { get; set; } = [];
}
