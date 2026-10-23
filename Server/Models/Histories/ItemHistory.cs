using Tower.Server.Utilities.Changelogs;

namespace Tower.Server.Models.Histories;

public record ItemHistory(string Slug, int? EternalId, List<int> AbilityIds, List<ItemSnapshot> Versions);
