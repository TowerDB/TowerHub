namespace Tower.Server.Models.Responses;

/// <summary>An eternal as of the latest patch, as shown on its own page.</summary>
/// <param name="Description">The eternal's lore.</param>
/// <param name="IsActive">In rotation.</param>
/// <param name="Ability">The eternal's core ability, or null if it has no version yet.</param>
/// <param name="Items">The eternal's items that are in the game, ordered by slot then name.</param>
public record EternalDetails(string Slug, string Name, string Title, string Description, string SetBonusName, string SetBonusDescription, bool IsActive, AbilityDetails? Ability, List<EternalItem> Items);
