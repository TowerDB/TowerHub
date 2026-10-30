namespace Tower.Server.Models.Entities;

public class GuideCommentReport : Report
{
    public int CommentId { get; set; }

    public GuideComment Comment { get; set; } = null!;
}
