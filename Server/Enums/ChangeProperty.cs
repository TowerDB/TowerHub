namespace Tower.Server.Enums;

/// <summary>What a change in a changelog changed. Declared in the order a subject's changes are listed.</summary>
public enum ChangeProperty
{
    /// <summary>In rotation for an eternal, in the game for an item.</summary>
    IsActive,
    SetBonusDescription,
    MaxStackCount,
    /// <summary>An ability an item gained after it was added.</summary>
    Ability,
    Mechanic,
    Damage,
    Stat,
    UpgradeEffect,
}
