namespace Tower.Server.Models.Entities;

public class NewsCommentReport : Report
{
    public int CommentId { get; set; }

    public NewsComment Comment { get; set; } = null!;
}
