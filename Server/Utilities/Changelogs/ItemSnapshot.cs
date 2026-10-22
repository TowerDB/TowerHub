using Tower.Server.Enums;

namespace Tower.Server.Utilities.Changelogs;

/// <summary>An item's own fields as of a patch. Its abilities have snapshots of their own, as they version on their own.</summary>
/// <param name="IsActive">In game.</param>
public record ItemSnapshot(int PatchId, string Name, short MaxStackCount, bool IsActive) : IVersionSnapshot
{
    public List<Fact> ToFacts()
    {
        return
        [
            new(ChangeProperty.IsActive, null, null, Fact.Format(IsActive)),
            new(ChangeProperty.MaxStackCount, null, null, Fact.Format(MaxStackCount)),
        ];
    }
}
