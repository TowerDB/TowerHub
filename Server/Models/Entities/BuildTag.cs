using Tower.Server.Enums;

namespace Tower.Server.Models.Entities;

public class BuildTag
{
    public int BuildId { get; set; }
    public Tag Tag { get; set; }

    public Build Build { get; set; } = null!;
}
