namespace Tower.Server.Models.Arkheron;

/// <summary>items/en-US.json from the Arkheron API: everything in the build, in English.</summary>
/// <param name="MetaAbilities">Anchors.</param>
public record ArkheronLocale(List<ArkheronItem> Items, List<ArkheronEternal> Eternals, List<ArkheronMetaAbility> MetaAbilities);
