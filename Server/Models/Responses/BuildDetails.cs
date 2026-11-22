using Tower.Server.Enums;

namespace Tower.Server.Models.Responses;

/// <summary>A whole build, with its items as they were in the patch it's locked to.</summary>
/// <param name="Summary">Markdown.</param>
/// <param name="Author">The author's username.</param>
/// <param name="AuthorBadge">Shown beside the author's name.</param>
/// <param name="Tags">In the order the Tag enum declares them.</param>
/// <param name="Patch">The version of the patch the build is locked to, which was current when it was last saved.</param>
/// <param name="UpdatedAt">Null until the build is edited.</param>
/// <param name="SetBonuses">
/// The set bonus of each eternal that at least two of the build's items belong to, as it was in the build's patch, in the
/// order of the items.
/// </param>
/// <param name="Changes">
/// What has changed since the build's patch about its items, their abilities and their eternals' set bonuses. Empty when
/// the build is up to date. Leaving the game isn't listed, as <paramref name="UnavailableItems"/> covers it.
/// </param>
/// <param name="UnavailableItems">The names of the build's items that are no longer in the game, in loadout order.</param>
/// <param name="OutOfRotationItems">
/// The names of the build's items that are still in the game but belong to an eternal that's out of rotation, in loadout order.
/// </param>
/// <param name="CanEdit">Whether the signed-in user can edit and delete the build.</param>
public record BuildDetails(
    int Id,
    string Slug,
    string Name,
    string Summary,
    int AuthorId,
    string Author,
    BadgeSummary? AuthorBadge,
    List<Tag> Tags,
    string Patch,
    DateTimeOffset PublishedAt,
    DateTimeOffset? UpdatedAt,
    BuildLoadout Loadout,
    List<BuildSetBonus> SetBonuses,
    List<ChangelogSubject> Changes,
    List<string> UnavailableItems,
    List<string> OutOfRotationItems,
    bool CanEdit);
