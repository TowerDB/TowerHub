namespace Tower.Server.Models.Arkheron;

/// <summary>items/index.json from the Arkheron API, which describes its current build.</summary>
public record ArkheronIndex(string Version, DateTimeOffset GeneratedAtUtc);
