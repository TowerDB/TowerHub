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
public class GuidesController(GuideAccessor guides, UserAccessor userAccessor) : TowerController(userAccessor)
{
    private const int DefaultPageSize = 10;
    private const int MaxPageSize = 50;

    /// <summary>
    /// A page of the published guides, newest first by default, without their bodies, narrowed by a search of the titles, by category and by the author's username. page counts from 1, and pageSize
    /// defaults to 10 and is capped at 50.
    /// </summary>
    [HttpGet]
    public async Task<PagedResults<GuideSummary>> GetPageAsync(string? search, GuideCategory? category, string? author, Sort? sort, int? page, int? pageSize, CancellationToken cancellationToken)
    {
        string? text = string.IsNullOrWhiteSpace(search) ? null : search.Trim();
        string? username = string.IsNullOrWhiteSpace(author) ? null : author.Trim();
        int pageNumber = page > 0 ? page.Value : 1;
        int size = pageSize > 0 ? Math.Min(pageSize.Value, MaxPageSize) : DefaultPageSize;
        GuideFilters filters = new(text, category, username);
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

    /// <summary>The signed-in user's drafts, most recently saved first, without their bodies.</summary>
    [Authorize]
    [HttpGet("drafts")]
    public async Task<ActionResult<List<GuideSummary>>> GetDraftsAsync(CancellationToken cancellationToken)
    {
        CurrentUser? user = await GetCurrentUserAsync(cancellationToken);
        if (user is null)
        {
            return Unauthorized();
        }

        return await guides.GetDraftsAsync(user.Id, cancellationToken);
    }

    /// <summary>A published guide, or a draft for its author alone.</summary>
    [HttpGet("{slug}")]
    public async Task<ActionResult<GuideDetails>> GetAsync(string slug, CancellationToken cancellationToken)
    {
        CurrentUser? user = await GetCurrentUserAsync(cancellationToken);
        GuideDetails? guide = await guides.GetAsync(slug, user, cancellationToken);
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
        GuideContents contents = new(request.Title, request.Summary, request.Body);
        return await AddAsync(contents, request.Category!.Value, true, cancellationToken);
    }

    /// <summary>Starts a draft that only the signed-in user can see.</summary>
    [Authorize]
    [HttpPost("drafts")]
    public async Task<ActionResult<GuideDetails>> CreateDraftAsync(NewGuideDraftRequest request, CancellationToken cancellationToken)
    {
        GuideContents contents = new(request.Title, request.Summary, request.Body);
        return await AddAsync(contents, request.Category!.Value, false, cancellationToken);
    }

    /// <summary>Replaces the contents of a published guide, whose author and publish date stay the same, or publishes a draft with them.</summary>
    [Authorize]
    [HttpPut("{slug}")]
    public async Task<ActionResult<GuideDetails>> UpdateAsync(string slug, ArticleRequest request, CancellationToken cancellationToken)
    {
        CurrentUser? user = await GetCurrentUserAsync(cancellationToken);
        if (user is null)
        {
            return Unauthorized();
        }

        GuideOwner? owner = await guides.GetOwnerAsync(slug, cancellationToken);
        if (owner is null || !user.CanEditGuide(owner) || user.IsRestrictedFromGuideBody(owner.Category, request.Body))
        {
            return NotFound();
        }

        GuideContents contents = new(request.Title, request.Summary, request.Body);
        if (owner.IsPublished)
        {
            await guides.UpdateAsync(slug, contents, cancellationToken);
        }
        else
        {
            await guides.PublishAsync(slug, contents, cancellationToken);
        }

        GuideDetails? guide = await guides.GetAsync(slug, user, cancellationToken);
        if (guide is null)
        {
            return NotFound();
        }

        return guide;
    }

    /// <summary>Saves a draft, which stays a draft. A published guide can't become one again.</summary>
    [Authorize]
    [HttpPut("drafts/{slug}")]
    public async Task<ActionResult<GuideDetails>> SaveDraftAsync(string slug, GuideDraftRequest request, CancellationToken cancellationToken)
    {
        CurrentUser? user = await GetCurrentUserAsync(cancellationToken);
        if (user is null)
        {
            return Unauthorized();
        }

        GuideOwner? owner = await guides.GetOwnerAsync(slug, cancellationToken);
        if (owner is null || owner.IsPublished || !user.CanEditGuide(owner) || user.IsRestrictedFromGuideBody(owner.Category, request.Body))
        {
            return NotFound();
        }

        await guides.UpdateAsync(slug, new GuideContents(request.Title, request.Summary, request.Body), cancellationToken);
        GuideDetails? guide = await guides.GetAsync(slug, user, cancellationToken);
        if (guide is null)
        {
            return NotFound();
        }

        return guide;
    }

    [Authorize]
    [HttpDelete("{slug}")]
    public async Task<IActionResult> DeleteAsync(string slug, CancellationToken cancellationToken)
    {
        CurrentUser? user = await GetCurrentUserAsync(cancellationToken);
        if (user is null)
        {
            return Unauthorized();
        }

        GuideOwner? owner = await guides.GetOwnerAsync(slug, cancellationToken);
        if (owner is null || !user.CanDeleteGuide(owner))
        {
            return NotFound();
        }

        await guides.DeleteAsync(slug, cancellationToken);
        return NoContent();
    }

    private async Task<ActionResult<GuideDetails>> AddAsync(GuideContents contents, GuideCategory category, bool isPublished, CancellationToken cancellationToken)
    {
        CurrentUser? user = await GetCurrentUserAsync(cancellationToken);
        if (user is null)
        {
            return Unauthorized();
        }
        else if (!user.CanWriteGuide(category) || user.IsRestrictedFromGuideBody(category, contents.Body))
        {
            return NotFound();
        }

        string slug = await guides.CreateAsync(contents, category, user.Id, isPublished, cancellationToken);
        GuideDetails? guide = await guides.GetAsync(slug, user, cancellationToken);
        return Created($"/api/guides/{guide?.Slug}", guide);
    }
}
