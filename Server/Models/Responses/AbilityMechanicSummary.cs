namespace Tower.Server.Models.Responses;

/// <param name="Definition">The mechanic's glossary definition.</param>
/// <param name="UnlockedAtLevel">The ability level that adds the mechanic.</param>
public record AbilityMechanicSummary(string Name, string Definition, short UnlockedAtLevel);
