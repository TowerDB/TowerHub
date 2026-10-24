namespace Tower.Server.Models.Builds;

/// <summary>The Id of each item in a build's loadout.</summary>
public record BuildItems(int Crown, int Amulet, int FirstWeapon, int SecondWeapon, int Anchor, int Consumable)
{
    /// <summary>In loadout order: crown, amulet, the weapons, then the anchor and the consumable.</summary>
    public List<int> ToList()
    {
        return [Crown, Amulet, FirstWeapon, SecondWeapon, Anchor, Consumable];
    }
}
