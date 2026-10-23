namespace Tower.Server.Models.Responses;

/// <summary>The game as of the latest patch, without its version history.</summary>
/// <param name="Eternals">Ordered by name.</param>
/// <param name="Items">Every item in the game, ordered by slot then name.</param>
public record GameDataResponse(IReadOnlyList<EternalDetails> Eternals, IReadOnlyList<ItemDetails> Items);
