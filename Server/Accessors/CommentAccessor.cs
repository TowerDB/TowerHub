using Microsoft.EntityFrameworkCore;
using Tower.Server.Enums;
using Tower.Server.Models.Entities;
using Tower.Server.Models.Responses;
using Tower.Server.Utilities;
using Tower.Server.Utilities.Extensions;

namespace Tower.Server.Accessors;

public class CommentAccessor(TowerDbContext db, TimeProvider time)
{
    private record ReplyTally(int? ParentId, int Count);

    private record CommentCounts(int TopLevel, int All);

    /// <summary>How many top-level comments make a page.</summary>
    public const int PageSize = 10;

    /// <summary>How many replies a thread shows at first, and how many each request for more adds.</summary>
    public const int ReplyPageSize = 5;

    /// <summary>Whether the article, build or published guide exists.</summary>
    public async Task<bool> TargetExistsAsync(CommentTarget target, int targetId, CancellationToken cancellationToken)
    {
        return target switch
        {
            CommentTarget.News => await db.NewsArticles.AnyAsync(article => article.Id == targetId, cancellationToken),
            CommentTarget.Guides => await db.Guides.AnyAsync(guide => guide.Id == targetId && guide.IsPublished, cancellationToken),
            _ => await db.Builds.AnyAsync(build => build.Id == targetId, cancellationToken),
        };
    }

    /// <summary>
    /// A page of the target's top-level comments, newest first, each with its first replies. Page counts from 1. The user is
    /// null when no one is signed in.
    /// </summary>
    public async Task<CommentPage> GetPageAsync(CommentTarget target, int targetId, int page, CurrentUser? user, CancellationToken cancellationToken)
    {
        IQueryable<Comment> all = GetCommentsForTarget(target, targetId);
        CommentCounts counts = await all
            .GroupBy(comment => 1)
            .Select(group => new CommentCounts(group.Count(comment => comment.ParentId == null), group.Count()))
            .SingleOrDefaultAsync(cancellationToken) ?? new(0, 0);

        // Ordered again in memory, as the join that adds who a reply answers doesn't keep the order.
        List<CommentDetails> comments = (await all
            .Where(comment => comment.ParentId == null)
            .OrderByDescending(comment => comment.PublishedAt)
            .ThenByDescending(comment => comment.Id)
            .Skip(Paging.Offset(page, PageSize))
            .Take(PageSize)
            .SelectDetails(all)
            .ToListAsync(cancellationToken))
            .OrderByDescending(comment => comment.PublishedAt)
            .ThenByDescending(comment => comment.Id)
            .ToList();
        if (comments.Count == 0)
        {
            return new CommentPage([], counts.TopLevel, counts.All);
        }

        List<int> ids = comments.Select(comment => comment.Id).ToList();

        // A reply is in its thread's first page when fewer than a page of its siblings come before it.
        List<CommentDetails> replies = await all
            .Where(reply => reply.ParentId != null
                && ids.Contains(reply.ParentId.Value)
                && all.Count(sibling => sibling.ParentId == reply.ParentId
                    && (sibling.PublishedAt < reply.PublishedAt
                        || (sibling.PublishedAt == reply.PublishedAt && sibling.Id < reply.Id))) < ReplyPageSize)
            .SelectDetails(all)
            .ToListAsync(cancellationToken);
        Dictionary<int, int> replyCounts = (await all
            .Where(comment => comment.ParentId != null && ids.Contains(comment.ParentId.Value))
            .GroupBy(comment => comment.ParentId)
            .Select(group => new ReplyTally(group.Key, group.Count()))
            .ToListAsync(cancellationToken))
            .ToDictionary(tally => tally.ParentId!.Value, tally => tally.Count);
        ILookup<int?, CommentDetails> repliesByParent = replies
            .OrderBy(reply => reply.PublishedAt)
            .ThenBy(reply => reply.Id)
            .ToLookup(reply => reply.ParentId, reply => WithEditAndDeleteFlags(reply, user));

        List<CommentThread> threads = comments
            .Select(comment => new CommentThread(
                WithEditAndDeleteFlags(comment, user),
                repliesByParent[comment.Id].ToList(),
                replyCounts.GetValueOrDefault(comment.Id)))
            .ToList();
        return new CommentPage(threads, counts.TopLevel, counts.All);
    }

    /// <summary>A page of a top-level comment's replies, oldest first, after the first skip of them.</summary>
    public async Task<List<CommentDetails>> GetRepliesAsync(CommentTarget target, int targetId, int parentId, int skip, CurrentUser? user, CancellationToken cancellationToken)
    {
        IQueryable<Comment> all = GetCommentsForTarget(target, targetId);
        List<CommentDetails> replies = await all
            .Where(comment => comment.ParentId == parentId)
            .OrderBy(comment => comment.PublishedAt)
            .ThenBy(comment => comment.Id)
            .Skip(skip)
            .Take(ReplyPageSize)
            .SelectDetails(all)
            .ToListAsync(cancellationToken);
        return replies
            .OrderBy(reply => reply.PublishedAt)
            .ThenBy(reply => reply.Id)
            .Select(reply => WithEditAndDeleteFlags(reply, user))
            .ToList();
    }

    /// <summary>Null when the target has no such comment.</summary>
    public async Task<CommentDetails?> GetAsync(CommentTarget target, int targetId, int id, CurrentUser? user, CancellationToken cancellationToken)
    {
        IQueryable<Comment> all = GetCommentsForTarget(target, targetId);
        CommentDetails? details = await all
            .Where(comment => comment.Id == id)
            .SelectDetails(all)
            .SingleOrDefaultAsync(cancellationToken);

        return details is null ? null : WithEditAndDeleteFlags(details, user);
    }

    /// <summary>Null when the target has no such comment.</summary>
    public async Task<CommentLookup?> FindAsync(CommentTarget target, int targetId, int id, CancellationToken cancellationToken)
    {
        return await GetCommentsForTarget(target, targetId)
            .Where(comment => comment.Id == id)
            .Select(comment => new CommentLookup(comment.AuthorId, comment.ParentId))
            .SingleOrDefaultAsync(cancellationToken);
    }

    /// <summary>
    /// Publishes the comment now and returns its Id. The parent is null for a top-level comment. Null when the target or a
    /// comment it answers was deleted in the meantime.
    /// </summary>
    public async Task<int?> CreateAsync(CommentTarget target, int targetId, int? parentId, int? replyToId, int authorId, string body, CancellationToken cancellationToken)
    {
        string text = body.Trim();
        DateTimeOffset now = time.GetUtcNow();
        Comment comment = target switch
        {
            CommentTarget.News => new NewsComment { NewsArticleId = targetId, Body = text },
            CommentTarget.Guides => new GuideComment { GuideId = targetId, Body = text },
            _ => new BuildComment { BuildId = targetId, Body = text },
        };
        comment.ParentId = parentId;
        comment.ReplyToId = replyToId;
        comment.AuthorId = authorId;
        comment.PublishedAt = now;
        db.Add(comment);
        try
        {
            await db.SaveChangesAsync(cancellationToken);
        }
        catch (DbUpdateException exception) when (exception.IsForeignKeyViolation())
        {
            db.ChangeTracker.Clear();
            return null;
        }

        return comment.Id;
    }

    public async Task UpdateAsync(CommentTarget target, int targetId, int id, string body, CancellationToken cancellationToken)
    {
        string text = body.Trim();
        DateTimeOffset now = time.GetUtcNow();

        await GetCommentsForTarget(target, targetId)
            .Where(comment => comment.Id == id)
            .ExecuteUpdateAsync(
                setters => setters
                    .SetProperty(comment => comment.Body, text)
                    .SetProperty(comment => comment.UpdatedAt, now),
                cancellationToken);
    }

    /// <summary>
    /// Deletes the comment. The database deletes the replies under a top-level comment with it, and the replies that answer
    /// a reply. Returns how many comments that took.
    /// </summary>
    public async Task<int> DeleteAsync(CommentTarget target, int targetId, int id, CancellationToken cancellationToken)
    {
        IQueryable<Comment> all = GetCommentsForTarget(target, targetId);
        int before = await all.CountAsync(cancellationToken);
        await all.Where(comment => comment.Id == id).ExecuteDeleteAsync(cancellationToken);
        return before - await all.CountAsync(cancellationToken);
    }

    private static CommentDetails WithEditAndDeleteFlags(CommentDetails comment, CurrentUser? user)
    {
        return comment with
        {
            CanEdit = user is not null && user.CanEditComment(comment.AuthorId),
            CanDelete = user is not null && user.CanManage(comment.AuthorId),
        };
    }

    /// <summary>The target's comments, found through the column that names it.</summary>
    private IQueryable<Comment> GetCommentsForTarget(CommentTarget target, int targetId)
    {
        return target switch
        {
            CommentTarget.News => db.NewsComments.AsNoTracking().Where(comment => comment.NewsArticleId == targetId),
            CommentTarget.Guides => db.GuideComments.AsNoTracking().Where(comment => comment.GuideId == targetId),
            _ => db.BuildComments.AsNoTracking().Where(comment => comment.BuildId == targetId),
        };
    }
}
