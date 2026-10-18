namespace Tower.Server.Models;

public class Patch
{
    public int Id { get; set; }
    public required string Version { get; set; }
    public DateOnly ReleasedOn { get; set; }
}
