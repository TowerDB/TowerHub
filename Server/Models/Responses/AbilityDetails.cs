namespace Tower.Server.Models.Responses;

/// <summary>An ability's latest version, with what it does at each level.</summary>
/// <param name="Mechanics">Ordered by the level that unlocks them, then name.</param>
/// <param name="Levels">Levels 1 to 3, in order.</param>
public record AbilityDetails(string Name, string Description, List<AbilityMechanicSummary> Mechanics, List<AbilityLevelDetails> Levels);
