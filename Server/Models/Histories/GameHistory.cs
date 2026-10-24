using Tower.Server.Models.Entities;
using Tower.Server.Utilities.Changelogs;

namespace Tower.Server.Models.Histories;

/// <summary>Every version of every eternal, item and ability, for changelogs and for reading the game as of any patch.</summary>
/// <param name="Patches">In release order.</param>
/// <param name="Items">Ordered by slot, then by latest name, as an eternal's changelog lists its items.</param>
/// <param name="Abilities">Each ability's versions, by its Id.</param>
public record GameHistory(
    List<Patch> Patches,
    List<EternalHistory> Eternals,
    List<ItemHistory> Items,
    Dictionary<int, List<IVersionSnapshot>> Abilities);
