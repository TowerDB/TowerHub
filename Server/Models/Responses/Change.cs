using Tower.Server.Enums;

namespace Tower.Server.Models.Responses;

/// <param name="Ability">
/// Which of an item's abilities changed, named only when the item has more than one or the ability was renamed.
/// </param>
/// <param name="Name">The stat, mechanic or new ability, for those properties.</param>
/// <param name="Unit">The stat's unit, for a stat.</param>
/// <param name="Values">
/// One per level that changed, or a single one with no level when the property doesn't vary by level or every level
/// changed the same way. Empty for a title, description, lore or new ability, which only say they changed.
/// </param>
public record Change(ChangeProperty Property, ChangeKind Kind, string? Ability, string? Name, Unit? Unit, List<ChangeValue> Values);
