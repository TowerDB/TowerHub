using Tower.Server.Enums;

namespace Tower.Server.Models.Builds;

/// <summary>A build as the database holds it, before its items are read from the game data as of its patch.</summary>
/// <param name="Author">The author's username.</param>
/// <param name="Tags">In the order the Tag enum declares them.</param>
public record BuildRow(
    int Id,
    string Slug,
    int AuthorId,
    string Author,
    Role AuthorRole,
    string Name,
    string Summary,
    int PatchId,
    List<Tag> Tags,
    BuildItems Items,
    DateTimeOffset PublishedAt,
    DateTimeOffset? UpdatedAt);
