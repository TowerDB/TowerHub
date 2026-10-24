namespace Tower.Server.Models.Entities;

public class GuideRating : Rating
{
    public int GuideId { get; set; }

    public Guide Guide { get; set; } = null!;
}
