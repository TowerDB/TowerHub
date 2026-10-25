namespace Tower.Server.Models.Entities;

public class Guide : ISortable
{
    public int Id { get; set; }
    /// <summary>Null for general guides.</summary>
    public int? EternalId { get; set; }
    public int AuthorId { get; set; }
    public required string Title { get; set; }
    public required string Summary { get; set; }
    public required string Body { get; set; }
    public DateTimeOffset PublishedAt { get; set; }
    /// <summary>Null until the guide is edited.</summary>
    public DateTimeOffset? UpdatedAt { get; set; }

    public Eternal? Eternal { get; set; }
    public User Author { get; set; } = null!;
}
