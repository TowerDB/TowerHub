namespace Tower.Server.Models.Arkheron;

/// <summary>An eternal from the Arkheron API.</summary>
/// <param name="Name">The game's E number, such as E04.</param>
public record ArkheronEternal(string Name, string DisplayName, string Icon, ArkheronAbility Ability, List<ArkheronSetBonus> SetBonuses);
