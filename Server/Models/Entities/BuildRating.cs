namespace Tower.Server.Models.Entities;

public class BuildRating : Rating
{
    public int BuildId { get; set; }

    public Build Build { get; set; } = null!;
}
