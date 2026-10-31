namespace Tower.Server.Models.Entities;

/// <summary>A loadout a user published. Its items are read as of <see cref="PatchId"/>, not the latest patch.</summary>
public class Build : ISortable, ISlugged
{
    public int Id { get; set; }
    /// <summary>Its address, from its name. It stays the same when the build is edited, so links to it keep working.</summary>
    public required string Slug { get; set; }
    public int AuthorId { get; set; }
    /// <summary>The patch that was current when the build was last saved.</summary>
    public int PatchId { get; set; }
    public required string Name { get; set; }
    /// <summary>Plain text, not Markdown.</summary>
    public required string Summary { get; set; }
    public int CrownId { get; set; }
    public int AmuletId { get; set; }
    public int FirstWeaponId { get; set; }
    public int SecondWeaponId { get; set; }
    public int AnchorId { get; set; }
    public int ConsumableId { get; set; }
    public DateTimeOffset PublishedAt { get; set; }
    /// <summary>Null until the build is edited.</summary>
    public DateTimeOffset? UpdatedAt { get; set; }

    public User Author { get; set; } = null!;
    public Patch Patch { get; set; } = null!;
    public Item Crown { get; set; } = null!;
    public Item Amulet { get; set; } = null!;
    public Item FirstWeapon { get; set; } = null!;
    public Item SecondWeapon { get; set; } = null!;
    public Item Anchor { get; set; } = null!;
    public Item Consumable { get; set; } = null!;
    public List<BuildTag> Tags { get; set; } = [];
}
