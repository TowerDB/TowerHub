namespace Tower.Server.Models.Entities;

/// <summary>The columns every comments table shares. Each target has its own table, so this is not mapped itself.</summary>
public abstract class Comment
{
    public int Id { get; set; }
    /// <summary>Null for a top-level comment. The database keeps a reply on its parent's target.</summary>
    public int? ParentId { get; set; }
    /// <summary>
    /// The comment this answers, when that isn't its parent: a reply to a reply sits under the top-level comment but answers
    /// the reply. Null otherwise, as a reply to a top-level comment answers its parent.
    /// </summary>
    public int? ReplyToId { get; set; }
    public int AuthorId { get; set; }
    /// <summary>Plain text, 1 to 500 characters.</summary>
    public required string Body { get; set; }
    public DateTimeOffset PublishedAt { get; set; }
    /// <summary>Null until the comment is edited.</summary>
    public DateTimeOffset? UpdatedAt { get; set; }

    public User Author { get; set; } = null!;
}
