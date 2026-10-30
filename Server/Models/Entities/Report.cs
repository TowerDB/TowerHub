namespace Tower.Server.Models.Entities;

/// <summary>The columns every reports table shares. Each target has its own table, so this is not mapped itself.</summary>
public abstract class Report
{
    public int ReporterId { get; set; }
    public DateTimeOffset ReportedAt { get; set; }

    public User Reporter { get; set; } = null!;
}
