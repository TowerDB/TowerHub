namespace Tower.Server.Utilities.Extensions;

public static class NewsArticleExtensions
{
    /// <summary>The client's page for posting news is /news/new, which would hide an article with this slug.</summary>
    public static readonly string[] ReservedSlugs = ["new"];
}
