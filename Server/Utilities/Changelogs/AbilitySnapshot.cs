using Tower.Server.Enums;
using Tower.Server.Models.Responses;

namespace Tower.Server.Utilities.Changelogs;

public record AbilitySnapshot(int PatchId, AbilityDetails Ability) : IVersionSnapshot
{
    public string Name { get { return Ability.Name; } }

    public List<Fact> ToFacts()
    {
        return
        [
            .. Ability.Mechanics.Select(mechanic => new Fact(ChangeProperty.Mechanic, mechanic.Name, null, Fact.Format(mechanic.UnlockedAtLevel))),
            .. Ability.Levels.SelectMany(LevelFacts),
        ];
    }

    private static List<Fact> LevelFacts(AbilityLevelDetails level)
    {
        return
        [
            new(ChangeProperty.Damage, null, level.Level, level.DamageText),
            new(ChangeProperty.UpgradeEffect, null, level.Level, level.UpgradeEffect),
            .. level.Stats.Select(stat => new Fact(ChangeProperty.Stat, stat.Name, level.Level, Fact.Format(stat.Value), stat.Unit)),
        ];
    }
}
