namespace Tower.Server.Models.Arkheron;

/// <summary>An item's or eternal's ability from the Arkheron API.</summary>
/// <param name="RepeatInterval">Seconds between ticks, for an ability that hits repeatedly.</param>
public record ArkheronAbility(
    string DisplayName,
    string DisplayDescription,
    string Icon,
    decimal Ammo,
    List<ArkheronMechanic> Mechanics,
    List<ArkheronStat> Stats,
    decimal? CooldownSeconds = null,
    decimal? ReloadTime = null,
    decimal? RepeatInterval = null);
