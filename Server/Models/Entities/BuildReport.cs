namespace Tower.Server.Models.Entities;

public class BuildReport : Report
{
    public int BuildId { get; set; }

    public Build Build { get; set; } = null!;
}
