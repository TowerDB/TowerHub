using Tower.Server.Utilities.Changelogs;

namespace Tower.Server.Models.Histories;

public record EternalHistory(int Id, string Slug, int AbilityId, List<EternalSnapshot> Versions);
