using Tower.Server.Enums;

namespace Tower.Server.Models.Entities;

public class Guide : ISortable, ISlugged
{
    public int Id { get; set; }
    /// <summary>Its address, from its title. It stays the same when the guide is edited, so links to it keep working.</summary>
    public required string Slug { get; set; }
    public int AuthorId { get; set; }
    public GuideCategory Category { get; set; } = GuideCategory.Community;
    /// <summary>The key of the client's template it was written in, set when it's started.</summary>
    public string Template { get; set; } = "community-general";
    public required string Title { get; set; }
    public required string Summary { get; set; }
    public required string Body { get; set; }
    /// <summary>The key of the site image its card shows. Null for the fallback image.</summary>
    public string? Thumbnail { get; set; }
    /// <summary>False for a draft, which only its author sees.</summary>
    public bool IsPublished { get; set; } = true;
    /// <summary>When a draft was started, until publishing it sets the real date.</summary>
    public DateTimeOffset PublishedAt { get; set; }
    /// <summary>Null until the guide is edited.</summary>
    public DateTimeOffset? UpdatedAt { get; set; }

    public User Author { get; set; } = null!;
}
