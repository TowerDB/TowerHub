namespace Tower.Server.Models.Entities;

public class BuildComment : Comment
{
    public int BuildId { get; set; }

    public Build Build { get; set; } = null!;
}
