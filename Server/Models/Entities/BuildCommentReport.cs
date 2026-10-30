namespace Tower.Server.Models.Entities;

public class BuildCommentReport : Report
{
    public int CommentId { get; set; }

    public BuildComment Comment { get; set; } = null!;
}
