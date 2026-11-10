namespace Tower.Server.Models.Arkheron;

/// <summary>An item's or eternal's ability from the Arkheron API.</summary>
/// <param name="RepeatInterval">Seconds between ticks, for an ability that hits repeatedly.</param>
/// <param name="DamageValues">The damage of each hit. A ramp has its lowest and highest.</param>
/// <param name="Attacks">The indexes into <paramref name="DamageValues"/> of each attack's hits, in the order they land.</param>
/// <param name="ChargeDamage">What the first hit ramps up to when charged.</param>
/// <param name="AreaOfEffectDamage">Splash damage that follows the last attack.</param>
/// <param name="IsHealing">The values are healing, not damage.</param>
public record ArkheronAbility(
    string DisplayName,
    string DisplayDescription,
    string Icon,
    decimal Ammo,
    List<ArkheronMechanic> Mechanics,
    List<ArkheronStat> Stats,
    decimal? CooldownSeconds = null,
    decimal? ReloadTime = null,
    decimal? RepeatInterval = null,
    string? DamageType = null,
    List<decimal>? DamageValues = null,
    List<List<int>>? Attacks = null,
    decimal? ChargeDamage = null,
    decimal? AreaOfEffectDamage = null,
    ArkheronDamageOverTime? DamageOverTime = null,
    bool IsHealing = false);
