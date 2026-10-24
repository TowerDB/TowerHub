using Tower.Server.Enums;
using Tower.Server.Utilities.Changelogs;

namespace Tower.Server.Models.Histories;

public record ItemHistory(int Id, string Slug, ItemSlot Slot, int? EternalId, List<int> AbilityIds, List<ItemSnapshot> Versions);
