using Tower.Server.Enums;

namespace Tower.Server.Utilities.Changelogs;

/// <summary>Something a changelog lists changes under: an eternal, its core ability or an item.</summary>
/// <param name="Slug">The item's, or the eternal's for an eternal and its core ability.</param>
/// <param name="Versions">Its own versions, in any order.</param>
/// <param name="Abilities">An item's abilities, primary first, each with its versions in any order. Empty for anything else.</param>
public record Subject(ChangelogSubjectKind Kind, string Slug, List<IVersionSnapshot> Versions, List<List<IVersionSnapshot>> Abilities);
