using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Tower.Server.Accessors;
using Tower.Server.Enums;
using Tower.Server.Models.Guides;
using Tower.Server.Models.Requests;
using Tower.Server.Models.Responses;

namespace Tower.Server.Controllers;

[ApiController]
[Route("api/[controller]")]
public class GuidesController(GuideAccessor guides, EternalAccessor eternals, UserAccessor userAccessor) : TowerController(userAccessor)
{
    private const int DefaultPageSize = 10;
    private const int MaxPageSize = 50;
    private const string CannotWrite = "Only creators can write guides.";
    private const string CannotEdit = "Only the guide's author or an admin can do this.";
    private const string UnknownEternal = "That eternal doesn't exist.";

    /// <summary>
    /// A page of the guides, newest first by default, without their bodies, narrowed by a search of the titles, by category (general, eternal or an eternal's slug) and by the author's username. page counts from 1, and pageSize
    /// defaults to 10 and is capped at 50.
    /// </summary>
    [HttpGet]
    public async Task<PagedResults<GuideSummary>> GetPageAsync(string? search, string? category, string? author, Sort? sort, int? page, int? pageSize, CancellationToken cancellationToken)
    {
        string? text = string.IsNullOrWhiteSpace(search) ? null : search.Trim();
        string? categoryName = string.IsNullOrWhiteSpace(category) ? null : category.Trim();
        string? username = string.IsNullOrWhiteSpace(author) ? null : author.Trim();
        int pageNumber = page > 0 ? page.Value : 1;
        int size = pageSize > 0 ? Math.Min(pageSize.Value, MaxPageSize) : DefaultPageSize;
        GuideFilters filters = new(text, categoryName, username);
        return await guides.GetPageAsync(filters, sort ?? Sort.Latest, pageNumber, size, cancellationToken);
    }

    /// <summary>
    /// Up to 10 usernames of those who have published a guide, in alphabetical order, narrowed by a search of the usernames, to
    /// suggest as an author to filter by.
    /// </summary>
    [HttpGet("authors")]
    public async Task<List<string>> GetAuthorsAsync(string? search, CancellationToken cancellationToken)
    {
        string? text = string.IsNullOrWhiteSpace(search) ? null : search.Trim();
        return await Users.GetGuideAuthorsAsync(text, 10, cancellationToken);
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult<GuideDetails>> GetAsync(int id, CancellationToken cancellationToken)
    {
        CurrentUser? user = await GetCurrentUserAsync(cancellationToken);
        GuideDetails? guide = await guides.GetAsync(id, user, cancellationToken);
        if (guide is null)
        {
            return NotFound();
        }

        return guide;
    }

    /// <summary>Publishes a guide under the signed-in user's username.</summary>
    [Authorize]
    [HttpPost]
    public async Task<ActionResult<GuideDetails>> CreateAsync(GuideRequest request, CancellationToken cancellationToken)
    {
        CurrentUser? user = await GetCurrentUserAsync(cancellationToken);
        if (user is null)
        {
            return Unauthorized();
        }
        else if (!user.CanWrite())
        {
            return Problem(statusCode: StatusCodes.Status403Forbidden, detail: CannotWrite);
        }
        // The username is the guide's byline.
        else if (user.Username is null)
        {
            return Problem(statusCode: StatusCodes.Status403Forbidden, detail: "Choose a username before you publish a guide.");
        }

        int? eternalId = request.EternalSlug is null ? null : await eternals.FindIdAsync(request.EternalSlug, cancellationToken);
        if (request.EternalSlug is not null && eternalId is null)
        {
            return Problem(statusCode: StatusCodes.Status400BadRequest, detail: UnknownEternal);
        }

        int id = await guides.CreateAsync(request, eternalId, user.Id, cancellationToken);
        GuideDetails? guide = await guides.GetAsync(id, user, cancellationToken);
        return Created($"/api/guides/{id}", guide);
    }

    /// <summary>Replaces the guide's contents. Its author and publish date stay the same.</summary>
    [Authorize]
    [HttpPut("{id:int}")]
    public async Task<ActionResult<GuideDetails>> UpdateAsync(int id, GuideRequest request, CancellationToken cancellationToken)
    {
        CurrentUser? user = await GetCurrentUserAsync(cancellationToken);
        if (user is null)
        {
            return Unauthorized();
        }

        int? authorId = await guides.GetAuthorIdAsync(id, cancellationToken);
        if (authorId is null)
        {
            return NotFound();
        }
        else if (!user.CanEdit(authorId.Value))
        {
            return Problem(statusCode: StatusCodes.Status403Forbidden, detail: CannotEdit);
        }

        int? eternalId = request.EternalSlug is null ? null : await eternals.FindIdAsync(request.EternalSlug, cancellationToken);
        if (request.EternalSlug is not null && eternalId is null)
        {
            return Problem(statusCode: StatusCodes.Status400BadRequest, detail: UnknownEternal);
        }

        await guides.UpdateAsync(id, request, eternalId, cancellationToken);
        GuideDetails? guide = await guides.GetAsync(id, user, cancellationToken);
        if (guide is null)
        {
            return NotFound();
        }

        return guide;
    }

    [Authorize]
    [HttpDelete("{id:int}")]
    public async Task<IActionResult> DeleteAsync(int id, CancellationToken cancellationToken)
    {
        CurrentUser? user = await GetCurrentUserAsync(cancellationToken);
        if (user is null)
        {
            return Unauthorized();
        }

        int? authorId = await guides.GetAuthorIdAsync(id, cancellationToken);
        if (authorId is null)
        {
            return NotFound();
        }
        else if (!user.CanEdit(authorId.Value))
        {
            return Problem(statusCode: StatusCodes.Status403Forbidden, detail: CannotEdit);
        }

        await guides.DeleteAsync(id, cancellationToken);
        return NoContent();
    }
}
