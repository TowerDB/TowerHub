namespace Tower.Server.Models.Arkheron;

/// <summary>Damage an ability applies over time, such as a burn.</summary>
public record ArkheronDamageOverTime(decimal TotalDamage, decimal DurationSeconds);
