namespace Tower.Server.Models.Entities;

public class GuideComment : Comment
{
    public int GuideId { get; set; }

    public Guide Guide { get; set; } = null!;
}
