namespace Tower.Server.Models.Entities;

public class GuideReport : Report
{
    public int GuideId { get; set; }

    public Guide Guide { get; set; } = null!;
}
