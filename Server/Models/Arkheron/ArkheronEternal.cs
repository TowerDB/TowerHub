namespace Tower.Server.Models.Arkheron;

/// <summary>An eternal from the Arkheron API.</summary>
/// <param name="Identifier">Starts with the game's E number, as in eternal_E04.</param>
/// <param name="Title">Such as "The Assassin". Builds before the second 1.0.0 revision have none.</param>
public record ArkheronEternal(string Identifier, string DisplayName, string Icon, ArkheronAbility Ability, List<ArkheronSetBonus> SetBonuses, string? Title = null);
