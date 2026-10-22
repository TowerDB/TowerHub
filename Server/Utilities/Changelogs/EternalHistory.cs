namespace Tower.Server.Utilities.Changelogs;

public record EternalHistory(int Id, string Slug, int AbilityId, List<EternalSnapshot> Versions);
