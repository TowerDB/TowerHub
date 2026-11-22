namespace Tower.Server.Models.Entities;

public class ClipReport : Report
{
    public int ClipId { get; set; }

    public Clip Clip { get; set; } = null!;
}
