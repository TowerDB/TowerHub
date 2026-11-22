using Tower.Server.Enums;

namespace Tower.Server.Models.Responses;

/// <summary>A build as it's listed, with its items as they were in its patch but without their abilities.</summary>
/// <param name="Author">The author's username.</param>
/// <param name="AuthorBadge">Shown beside the author's name.</param>
/// <param name="Tags">In the order the Tag enum declares them.</param>
/// <param name="Items">In loadout order: crown, amulet, the weapons, then the anchor and the consumable.</param>
/// <param name="SetBonuses">The set bonus of each eternal that at least two of the build's items belong to.</param>
public record BuildSummary(
    int Id,
    string Slug,
    string Name,
    string Author,
    BadgeSummary? AuthorBadge,
    List<Tag> Tags,
    DateTimeOffset PublishedAt,
    List<BuildSummaryItem> Items,
    List<BuildSetBonus> SetBonuses);

/// <param name="Name">As of the build's patch.</param>
public record BuildSummaryItem(string Slug, string Name);
