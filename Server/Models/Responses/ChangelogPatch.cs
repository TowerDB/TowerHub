namespace Tower.Server.Models.Responses;

/// <summary>What one patch changed, derived by comparing each version with the one before it.</summary>
/// <param name="Subjects">In the order the changelog was given them, such as an eternal, then its ability, then its items.</param>
public record ChangelogPatch(string Version, DateOnly ReleasedOn, List<ChangelogSubject> Subjects);
