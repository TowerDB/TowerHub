using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Tower.Server.Accessors;
using Tower.Server.Enums;
using Tower.Server.Models.Requests;
using Tower.Server.Models.Responses;
using Tower.Server.Utilities.Extensions;

namespace Tower.Server.Controllers;

[ApiController]
[Route("api/[controller]")]
public class NewsController(NewsAccessor news, UserAccessor userAccessor) : TowerController(userAccessor)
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
        CurrentUser? user = await GetCurrentUserAsync(cancellationToken);
        NewsArticleDetails? article = await news.GetAsync(slug, user, cancellationToken);
        if (article is null)
        {
            return NotFound();
        }

        return article;
    }

    /// <summary>Publishes TowerHub's own news under TowerHub Official, whichever admin writes it.</summary>
    [Authorize]
    [HttpPost]
    public async Task<ActionResult<NewsArticleDetails>> CreateAsync(ArticleRequest request, CancellationToken cancellationToken)
    {
        CurrentUser? user = await GetCurrentUserAsync(cancellationToken);
        if (user is null)
        {
            return Unauthorized();
        }
        else if (!user.CanPostNews())
        {
            return NotFound();
        }
        // The title becomes the article's address.
        else if (request.Title.ToSlug().Length == 0)
        {
            return Problem(statusCode: StatusCodes.Status400BadRequest, detail: "A title needs a letter or a number.");
        }

        string slug = await news.CreateAsync(request, cancellationToken);
        NewsArticleDetails? article = await news.GetAsync(slug, user, cancellationToken);
        return Created($"/api/news/{slug}", article);
    }

    /// <summary>Replaces the contents of one of TowerHub's own articles. Its slug, author and publish date stay the same.</summary>
    [Authorize]
    [HttpPut("{id:int}")]
    public async Task<ActionResult<NewsArticleDetails>> UpdateAsync(int id, ArticleRequest request, CancellationToken cancellationToken)
    {
        CurrentUser? user = await GetCurrentUserAsync(cancellationToken);
        if (user is null)
        {
            return Unauthorized();
        }
        else if (!user.CanPostNews() || !await news.IsTowerHubArticleAsync(id, cancellationToken))
        {
            return NotFound();
        }

        string? slug = await news.UpdateAsync(id, request, cancellationToken);
        NewsArticleDetails? article = slug is null ? null : await news.GetAsync(slug, user, cancellationToken);
        if (article is null)
        {
            return NotFound();
        }

        return article;
    }

    /// <summary>Deletes one of TowerHub's own articles, and its comments with it.</summary>
    [Authorize]
    [HttpDelete("{id:int}")]
    public async Task<IActionResult> DeleteAsync(int id, CancellationToken cancellationToken)
    {
        CurrentUser? user = await GetCurrentUserAsync(cancellationToken);
        if (user is null)
        {
            return Unauthorized();
        }
        else if (!user.CanPostNews() || !await news.IsTowerHubArticleAsync(id, cancellationToken))
        {
            return NotFound();
        }

        await news.DeleteAsync(id, cancellationToken);
        return NoContent();
    }
}
