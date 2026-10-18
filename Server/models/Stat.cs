namespace Tower.Server.Models;

public class Stat
{
    public int Id { get; set; }
    public required string Name { get; set; }
    public Unit Unit { get; set; }
}
