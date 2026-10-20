namespace Tower.Server.Models.Entities;

/// <summary>Stable identity of an ability. Its owner points at it: <see cref="Eternal.AbilityId"/> or <see cref="ItemAbility"/>.</summary>
public class Ability
{
    public int Id { get; set; }

    public List<AbilityVersion> Versions { get; set; } = [];
    /// <summary>Null until the ability has a version.</summary>
    public LatestAbilityVersion? Latest { get; set; }
}
