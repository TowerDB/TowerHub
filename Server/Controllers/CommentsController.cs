using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Tower.Server.Accessors;
using Tower.Server.Enums;
using Tower.Server.Models.Requests;
using Tower.Server.Models.Responses;

namespace Tower.Server.Controllers;

[ApiController]
[Route("api/[controller]")]
public class CommentsController(CommentAccessor comments, UserAccessor userAccessor) : TowerController(userAccessor)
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
    [Authorize]
    [HttpPost("{target}/{targetId:int}")]
    public async Task<ActionResult<CommentDetails>> CreateAsync(CommentTarget target, int targetId, CommentRequest request, CancellationToken cancellationToken)
    {
        CurrentUser? user = await GetCurrentUserAsync(cancellationToken);
        if (user is null)
        {
            return Unauthorized();
        }
        else if (user.IsBanned)
        {
            return Problem(statusCode: StatusCodes.Status403Forbidden, detail: "You can't comment while you're banned.");
        }
        else if (!user.CanComment())
        {
            return Problem(statusCode: StatusCodes.Status403Forbidden, detail: "Choose a username before you comment.");
        }
        else if (!await comments.TargetExistsAsync(target, targetId, cancellationToken))
        {
            return NotFound();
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

        int id = await comments.CreateAsync(target, targetId, parentId, replyToId, user.Id, request.Body, cancellationToken);
        CommentDetails? comment = await comments.GetAsync(target, targetId, id, user, cancellationToken);
        return Created($"/api/comments/{target.ToString().ToLowerInvariant()}/{targetId}", comment);
    }

    /// <summary>Replaces the comment's text. Its author, parent and publish date stay the same.</summary>
    [Authorize]
    [HttpPut("{target}/{targetId:int}/{id:int}")]
    public async Task<ActionResult<CommentDetails>> UpdateAsync(CommentTarget target, int targetId, int id, CommentEditRequest request, CancellationToken cancellationToken)
    {
        CurrentUser? user = await GetCurrentUserAsync(cancellationToken);
        if (user is null)
        {
            return Unauthorized();
        }

        CommentLookup? comment = await comments.FindAsync(target, targetId, id, cancellationToken);
        if (comment is null)
        {
            return NotFound();
        }
        else if (!user.CanEditComment(comment.AuthorId))
        {
            return Problem(statusCode: StatusCodes.Status403Forbidden, detail: "Only a comment's author can edit it.");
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
    [Authorize]
    [HttpDelete("{target}/{targetId:int}/{id:int}")]
    public async Task<ActionResult<CommentRemoval>> DeleteAsync(CommentTarget target, int targetId, int id, CancellationToken cancellationToken)
    {
        CurrentUser? user = await GetCurrentUserAsync(cancellationToken);
        if (user is null)
        {
            return Unauthorized();
        }

        CommentLookup? comment = await comments.FindAsync(target, targetId, id, cancellationToken);
        if (comment is null)
        {
            return NotFound();
        }
        else if (!user.CanDeleteComment(comment.AuthorId))
        {
            return Problem(statusCode: StatusCodes.Status403Forbidden, detail: "Only a comment's author or an admin can delete it.");
        }

        return new CommentRemoval(await comments.DeleteAsync(target, targetId, id, cancellationToken));
    }
}
