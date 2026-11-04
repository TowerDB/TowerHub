using Microsoft.AspNetCore.Mvc;
using Tower.Server.Accessors;
using Tower.Server.Enums;
using Tower.Server.Models.Requests;
using Tower.Server.Models.Responses;
using Tower.Server.Utilities;
using Tower.Server.Utilities.Auth;

namespace Tower.Server.Controllers;

[ApiController]
[Route("api/[controller]")]
public class CommentsController(CommentAccessor comments, ShadowRealm shadowRealm, UserAccessor userAccessor) : TowerController(userAccessor)
{
    /// <summary>
    /// A page of the top-level comments on an article, guide or build (target is news, guides or builds), newest first, ten to
    /// a page. Page counts from 1. Each comes with its first five replies, and replies sit one level deep.
    /// </summary>
    [HttpGet("{target}/{targetId:int}")]
    public async Task<ActionResult<CommentPage>> GetPageAsync(CommentTarget target, int targetId, int? page, CancellationToken cancellationToken)
    {
        if (!await comments.TargetExistsAsync(target, targetId, cancellationToken))
        {
            return NotFound();
        }

        CurrentUser? user = await GetCurrentUserAsync(cancellationToken);
        return await comments.GetPageAsync(target, targetId, page > 0 ? page.Value : 1, user, cancellationToken);
    }

    /// <summary>The next five replies to a top-level comment, oldest first, after the first skip of them.</summary>
    [HttpGet("{target}/{targetId:int}/{id:int}/replies")]
    public async Task<ActionResult<List<CommentDetails>>> GetRepliesAsync(CommentTarget target, int targetId, int id, int? skip, CancellationToken cancellationToken)
    {
        CommentLookup? comment = await comments.FindAsync(target, targetId, id, cancellationToken);
        if (comment is null || comment.ParentId is not null)
        {
            return NotFound();
        }

        CurrentUser? user = await GetCurrentUserAsync(cancellationToken);
        return await comments.GetRepliesAsync(target, targetId, id, skip > 0 ? skip.Value : 0, user, cancellationToken);
    }

    /// <summary>Publishes a comment under the signed-in user's username. A reply to a reply lands under the top-level comment.</summary>
    [SignedIn]
    [HttpPost("{target}/{targetId:int}")]
    public async Task<ActionResult<CommentDetails>> CreateAsync(CommentTarget target, int targetId, CommentRequest request, CancellationToken cancellationToken)
    {
        CurrentUser user = SignedInUser;
        if (!user.CanPublish() || !await comments.TargetExistsAsync(target, targetId, cancellationToken))
        {
            return NotFound();
        }
        else if (await shadowRealm.BanIfBlacklistedAsync(user, "a comment", [request.Body], cancellationToken))
        {
            return Problem(statusCode: StatusCodes.Status404NotFound, detail: ShadowRealm.BannedMessage);
        }

        int? parentId = null;
        int? replyToId = null;
        if (request.ParentId is not null)
        {
            CommentLookup? parent = await comments.FindAsync(target, targetId, request.ParentId.Value, cancellationToken);
            if (parent is null)
            {
                return Problem(statusCode: StatusCodes.Status400BadRequest, detail: "That comment doesn't exist.");
            }

            parentId = parent.ParentId ?? request.ParentId;
            // Under the top-level comment, but still answering the reply.
            replyToId = parent.ParentId is null ? null : request.ParentId;
        }

        int? id = await comments.CreateAsync(target, targetId, parentId, replyToId, user.Id, request.Body, cancellationToken);
        if (id is null)
        {
            return NotFound();
        }

        CommentDetails? comment = await comments.GetAsync(target, targetId, id.Value, user, cancellationToken);
        return Created($"/api/comments/{target.ToString().ToLowerInvariant()}/{targetId}", comment);
    }

    /// <summary>Replaces the comment's text. Its author, parent and publish date stay the same.</summary>
    [SignedIn]
    [HttpPut("{target}/{targetId:int}/{id:int}")]
    public async Task<ActionResult<CommentDetails>> UpdateAsync(CommentTarget target, int targetId, int id, CommentEditRequest request, CancellationToken cancellationToken)
    {
        CurrentUser user = SignedInUser;

        CommentLookup? comment = await comments.FindAsync(target, targetId, id, cancellationToken);
        if (comment is null || !user.CanEditComment(comment.AuthorId))
        {
            return NotFound();
        }
        else if (await shadowRealm.BanIfBlacklistedAsync(user, "a comment", [request.Body], cancellationToken))
        {
            return Problem(statusCode: StatusCodes.Status404NotFound, detail: ShadowRealm.BannedMessage);
        }

        await comments.UpdateAsync(target, targetId, id, request.Body, cancellationToken);
        CommentDetails? updated = await comments.GetAsync(target, targetId, id, user, cancellationToken);
        if (updated is null)
        {
            return NotFound();
        }

        return updated;
    }

    /// <summary>Deletes the comment, and with it every reply that answers it, and theirs in turn.</summary>
    [SignedIn]
    [HttpDelete("{target}/{targetId:int}/{id:int}")]
    public async Task<ActionResult<CommentRemoval>> DeleteAsync(CommentTarget target, int targetId, int id, CancellationToken cancellationToken)
    {
        CurrentUser user = SignedInUser;

        CommentLookup? comment = await comments.FindAsync(target, targetId, id, cancellationToken);
        if (comment is null || !user.CanManage(comment.AuthorId))
        {
            return NotFound();
        }

        return new CommentRemoval(await comments.DeleteAsync(target, targetId, id, cancellationToken));
    }
}
