using Tower.Server.Enums;

namespace Tower.Server.Models.Responses;

/// <summary>One eternal, core ability or item, and what a patch changed about it.</summary>
/// <param name="Slug">The item's, or the eternal's for an eternal and its core ability, which is how the client finds their art.</param>
/// <param name="Name">As of the latest patch, so a rename doesn't split the history.</param>
/// <param name="IsNew">It was added in this patch. The first patch on record is where the history starts, so nothing is new in it.</param>
public record ChangelogSubject(ChangelogSubjectKind Kind, string Slug, string Name, bool IsNew, List<Change> Changes);
