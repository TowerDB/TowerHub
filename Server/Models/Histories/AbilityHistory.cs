using Tower.Server.Models.Responses;
using Tower.Server.Utilities.Changelogs;

namespace Tower.Server.Models.Histories;

// Two lists in the same order, as the shared ability projection can't also carry each version's patch.
public record AbilityHistory(int Id, List<int> PatchIds, List<AbilityDetails> Versions);
