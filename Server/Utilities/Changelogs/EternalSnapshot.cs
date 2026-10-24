using Tower.Server.Enums;

namespace Tower.Server.Utilities.Changelogs;

/// <param name="IsActive">In rotation.</param>
public record EternalSnapshot(
    int PatchId,
    string Name,
    string SetBonusName,
    string SetBonusDescription,
    bool IsActive) : IVersionSnapshot
{
    public List<Fact> ToFacts()
    {
        return
        [
            new(ChangeProperty.IsActive, null, null, Fact.Format(IsActive)),
            new(ChangeProperty.SetBonusDescription, null, null, SetBonusDescription),
        ];
    }
}
