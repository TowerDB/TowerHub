namespace Tower.Server.Models.Responses;

/// <param name="DamageText">Display text such as "15 / 15 / 10+10".</param>
/// <param name="UpgradeEffect">The level's upgrade in words, if it has any. Its stats already include the change it describes.</param>
/// <param name="Stats">Ordered by name.</param>
public record AbilityLevelDetails(short Level, string? DamageText, string? UpgradeEffect, List<AbilityStatValue> Stats);
