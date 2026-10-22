namespace Tower.Server.Utilities.Changelogs;

public record ItemHistory(string Slug, int? EternalId, List<int> AbilityIds, List<ItemSnapshot> Versions);
