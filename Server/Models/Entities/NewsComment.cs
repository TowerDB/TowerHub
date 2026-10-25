namespace Tower.Server.Models.Entities;

public class NewsComment : Comment
{
    public int NewsArticleId { get; set; }

    public NewsArticle NewsArticle { get; set; } = null!;
}
