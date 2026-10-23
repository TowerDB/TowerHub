namespace Tower.Server.Models.Responses;

/// <summary>An eternal as of the latest patch. Its items are the ones in the game list with its slug.</summary>
/// <param name="Description">The eternal's lore.</param>
/// <param name="IsActive">In rotation.</param>
/// <param name="Ability">The eternal's core ability, or null if it has no version yet.</param>
public record EternalDetails(string Slug, string Name, string Title, string Description, string SetBonusName, string SetBonusDescription, bool IsActive, AbilityDetails? Ability);
