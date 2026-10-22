using Tower.Server.Models.Responses;

namespace Tower.Server.Utilities.Changelogs;

// Two lists in the same order, as the shared ability projection can't also carry each version's patch.
public record AbilityHistory(int Id, List<int> PatchIds, List<AbilityDetails> Versions);
