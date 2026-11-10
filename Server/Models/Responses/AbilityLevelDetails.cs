using Tower.Server.Utilities;

namespace Tower.Server.Models.Responses;

/// <param name="Attacks">Ordered by sequence, then hit.</param>
/// <param name="UpgradeEffect">The level's upgrade in words, if it has any. Its stats already include the change it describes.</param>
/// <param name="Stats">Ordered by name.</param>
public record AbilityLevelDetails(short Level, List<AttackValue> Attacks, string? UpgradeEffect, List<AbilityStatValue> Stats)
{
    /// <summary>The attacks as text, such as "15 / 15 / 10+10". Null when the ability has no damage.</summary>
    public string? DamageText { get { return DamageFormatter.Format(Attacks); } }
}
