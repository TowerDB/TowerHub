using Microsoft.AspNetCore.Mvc;
using Tower.Server.Accessors;
using Tower.Server.Enums;
using Tower.Server.Models.Builds;
using Tower.Server.Models.Requests;
using Tower.Server.Models.Responses;
using Tower.Server.Utilities;
using Tower.Server.Utilities.Auth;
using Tower.Server.Utilities.Cache;
using Tower.Server.Utilities.Changelogs;

namespace Tower.Server.Controllers;

[ApiController]
[Route("api/[controller]")]
public class BuildsController(BuildAccessor builds, GameDataCache cache, ShadowRealm shadowRealm, UserAccessor userAccessor) : TowerController(userAccessor)
{
    private const int DefaultPageSize = 10;
    private const int MaxPageSize = 50;
    private const string UnknownItem = "That item doesn't exist.";
    private const string SameWeaponTwice = "A build can't have the same weapon twice.";

    /// <summary>One of the loadout's slots, and the item the request puts in it.</summary>
    /// <param name="Description">How a refusal names the slot, such as "a crown".</param>
    private sealed record LoadoutSlot(string Slug, ItemSlot Slot, string Description);

    /// <summary>
    /// A page of the builds, newest first by default, narrowed by a search of the names, by tags (a build must have all of them),
    /// by the slug of an eternal one of its items belongs to, by the slug of an item it uses and by the author's username.
    /// page counts from 1, and pageSize defaults to 10 and is capped at 50.
    /// </summary>
    [HttpGet]
    public async Task<PagedResults<BuildSummary>> GetPageAsync(string? search, [FromQuery] List<Tag>? tags, string? eternal, string? item, string? author, Sort? sort, int? page, int? pageSize, CancellationToken cancellationToken)
    {
        string? text = string.IsNullOrWhiteSpace(search) ? null : search.Trim();
        string? eternalSlug = string.IsNullOrWhiteSpace(eternal) ? null : eternal.Trim();
        string? itemSlug = string.IsNullOrWhiteSpace(item) ? null : item.Trim();
        string? username = string.IsNullOrWhiteSpace(author) ? null : author.Trim();
        int pageNumber = page > 0 ? page.Value : 1;
        int size = pageSize > 0 ? Math.Min(pageSize.Value, MaxPageSize) : DefaultPageSize;
        BuildFilters filters = new(text, tags ?? [], eternalSlug, itemSlug, username);
        return await builds.GetPageAsync(filters, sort ?? Sort.Latest, pageNumber, size, cancellationToken);
    }

    /// <summary>
    /// Up to 10 usernames of those who have published a build, in alphabetical order, narrowed by a search of the usernames, to
    /// suggest as an author to filter by.
    /// </summary>
    [HttpGet("authors")]
    public async Task<List<string>> GetAuthorsAsync(string? search, CancellationToken cancellationToken)
    {
        string? text = string.IsNullOrWhiteSpace(search) ? null : search.Trim();
        return await Users.GetBuildAuthorsAsync(text, 10, cancellationToken);
    }

    /// <summary>The build, with its items as they were in its patch and what has changed since.</summary>
    [HttpGet("{slug}")]
    public async Task<ActionResult<BuildDetails>> GetAsync(string slug, CancellationToken cancellationToken)
    {
        CurrentUser? user = await GetCurrentUserAsync(cancellationToken);
        int? id = await builds.FindIdAsync(slug, cancellationToken);
        BuildDetails? build = id is null ? null : await builds.GetAsync(id.Value, user, cancellationToken);
        if (build is null)
        {
            return NotFound();
        }

        return build;
    }

    /// <summary>Publishes a build under the signed-in user's username, locked to the current patch.</summary>
    [SignedIn]
    [HttpPost]
    public async Task<ActionResult<BuildDetails>> CreateAsync(BuildRequest request, CancellationToken cancellationToken)
    {
        CurrentUser user = SignedInUser;
        if (!user.CanPublish() || user.IsRestrictedFrom(request.Summary))
        {
            return NotFound();
        }
        else if (await shadowRealm.BanIfBlacklistedAsync(user, "a build", [request.Name, request.Summary], cancellationToken))
        {
            return Problem(statusCode: StatusCodes.Status404NotFound, detail: ShadowRealm.BannedMessage);
        }

        GameTimeline timeline = (await cache.GetAsync(cancellationToken)).Timeline;
        string? problem = FindProblem(request, timeline);
        if (problem is not null)
        {
            return Problem(statusCode: StatusCodes.Status400BadRequest, detail: problem);
        }

        // An item in the game means a patch has been imported.
        int id = await builds.CreateAsync(request, ToItems(request, timeline), timeline.CurrentPatch!.Id, user.Id, cancellationToken);
        BuildDetails? build = await builds.GetAsync(id, user, cancellationToken);
        return Created($"/api/builds/{build?.Slug}", build);
    }

    /// <summary>Replaces the build's contents and locks it to the current patch. Its author and publish date stay the same.</summary>
    [SignedIn]
    [HttpPut("{id:int}")]
    public async Task<ActionResult<BuildDetails>> UpdateAsync(int id, BuildRequest request, CancellationToken cancellationToken)
    {
        CurrentUser user = SignedInUser;

        int? authorId = await builds.GetAuthorIdAsync(id, cancellationToken);
        if (authorId is null || !user.CanManage(authorId.Value) || user.IsRestrictedFrom(request.Summary))
        {
            return NotFound();
        }
        else if (await shadowRealm.BanIfBlacklistedAsync(user, "a build", [request.Name, request.Summary], cancellationToken))
        {
            return Problem(statusCode: StatusCodes.Status404NotFound, detail: ShadowRealm.BannedMessage);
        }

        GameTimeline timeline = (await cache.GetAsync(cancellationToken)).Timeline;
        string? problem = FindProblem(request, timeline);
        if (problem is not null)
        {
            return Problem(statusCode: StatusCodes.Status400BadRequest, detail: problem);
        }

        bool isUpdated = await builds.UpdateAsync(id, request, ToItems(request, timeline), timeline.CurrentPatch!.Id, cancellationToken);
        BuildDetails? build = isUpdated ? await builds.GetAsync(id, user, cancellationToken) : null;
        if (build is null)
        {
            return NotFound();
        }

        return build;
    }

    [SignedIn]
    [HttpDelete("{id:int}")]
    public async Task<IActionResult> DeleteAsync(int id, CancellationToken cancellationToken)
    {
        CurrentUser user = SignedInUser;

        int? authorId = await builds.GetAuthorIdAsync(id, cancellationToken);
        if (authorId is null || !user.CanManage(authorId.Value))
        {
            return NotFound();
        }

        await builds.DeleteAsync(id, cancellationToken);
        return NoContent();
    }

    /// <summary>Why the loadout can't be saved, or null when it can: each item must be in its slot and in the game.</summary>
    private static string? FindProblem(BuildRequest request, GameTimeline timeline)
    {
        LoadoutSlot[] slots =
        [
            new(request.CrownSlug, ItemSlot.Crown, "a crown"),
            new(request.AmuletSlug, ItemSlot.Amulet, "an amulet"),
            new(request.FirstWeaponSlug, ItemSlot.Weapon, "a weapon"),
            new(request.SecondWeaponSlug, ItemSlot.Weapon, "a weapon"),
            new(request.AnchorSlug, ItemSlot.Anchor, "an anchor"),
            new(request.ConsumableSlug, ItemSlot.Consumable, "a healing consumable"),
        ];
        foreach (LoadoutSlot slot in slots)
        {
            int? itemId = timeline.FindItemId(slot.Slug);
            if (itemId is null)
            {
                return UnknownItem;
            }
            else if (timeline.SlotOf(itemId.Value) != slot.Slot)
            {
                return $"{timeline.NameOf(itemId.Value)} isn't {slot.Description}.";
            }
            else if (!timeline.IsInGame(itemId.Value))
            {
                return $"{timeline.NameOf(itemId.Value)} isn't in the game.";
            }
        }

        if (request.FirstWeaponSlug == request.SecondWeaponSlug)
        {
            return SameWeaponTwice;
        }

        return null;
    }

    /// <summary>Only for a request <see cref="FindProblem"/> found nothing wrong with, so every slug names an item.</summary>
    private static BuildItems ToItems(BuildRequest request, GameTimeline timeline)
    {
        return new BuildItems(
            timeline.FindItemId(request.CrownSlug)!.Value,
            timeline.FindItemId(request.AmuletSlug)!.Value,
            timeline.FindItemId(request.FirstWeaponSlug)!.Value,
            timeline.FindItemId(request.SecondWeaponSlug)!.Value,
            timeline.FindItemId(request.AnchorSlug)!.Value,
            timeline.FindItemId(request.ConsumableSlug)!.Value);
    }
}
