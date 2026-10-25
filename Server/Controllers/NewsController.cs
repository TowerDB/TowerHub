using Microsoft.AspNetCore.Mvc;
using Tower.Server.Accessors;
using Tower.Server.Enums;
using Tower.Server.Models.Responses;

namespace Tower.Server.Controllers;

[ApiController]
[Route("api/[controller]")]
public class NewsController(NewsAccessor news) : ControllerBase
{
    private const int DefaultPageSize = 10;
    private const int MaxPageSize = 50;

    /// <summary>
    /// A page of the news, newest first unless sorted by trending, narrowed by a search of the titles and by category. News has
    /// no ratings, so top is ignored. page counts from 1, and pageSize defaults to 10 and is capped at 50.
    /// </summary>
    [HttpGet]
    public async Task<PagedResults<NewsArticleSummary>> GetPageAsync(string? search, NewsCategory? category, Sort? sort, int? page, int? pageSize, CancellationToken cancellationToken)
    {
        string? text = string.IsNullOrWhiteSpace(search) ? null : search.Trim();
        int pageNumber = page > 0 ? page.Value : 1;
        int size = pageSize > 0 ? Math.Min(pageSize.Value, MaxPageSize) : DefaultPageSize;
        return await news.GetPageAsync(text, category, sort ?? Sort.Latest, pageNumber, size, cancellationToken);
    }

    [HttpGet("{slug}")]
    public async Task<ActionResult<NewsArticleDetails>> GetAsync(string slug, CancellationToken cancellationToken)
    {
        NewsArticleDetails? article = await news.GetAsync(slug, cancellationToken);
        if (article is null)
        {
            return NotFound();
        }

        return article;
    }
}
