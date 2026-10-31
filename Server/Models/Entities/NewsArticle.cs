using Tower.Server.Enums;

namespace Tower.Server.Models.Entities;

public class NewsArticle : ISortable, ISlugged
{
    public int Id { get; set; }
    public required string Slug { get; set; }
    public NewsCategory Category { get; set; }
    public int AuthorId { get; set; }
    public required string Title { get; set; }
    public required string Summary { get; set; }
    public required string Body { get; set; }
    public DateTimeOffset PublishedAt { get; set; }
    /// <summary>The Steam announcement the article was imported from. Null for TowerHub's own articles.</summary>
    public string? SteamGid { get; set; }
    public string? ImageUrl { get; set; }

    public User Author { get; set; } = null!;
}
