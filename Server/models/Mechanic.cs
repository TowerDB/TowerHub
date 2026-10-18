namespace Tower.Server.Models;

/// <summary>A glossary term.</summary>
public class Mechanic
{
    public int Id { get; set; }
    public required string Name { get; set; }
    public required string Definition { get; set; }
}
