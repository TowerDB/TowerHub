namespace Tower.Server.Models.Entities;

/// <summary>Something a user can earn and show beside their name. Cosmetic: a badge gives no permissions.</summary>
public class Badge
{
    /// <summary>The client draws the badge's icon by it, so a badge's id never changes.</summary>
    public int Id { get; set; }
    public string Name { get; set; } = "";
    /// <summary>Shown as a tooltip.</summary>
    public string Description { get; set; } = "";
}
