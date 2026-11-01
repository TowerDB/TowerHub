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

    private record Answered(int Id, int AuthorId, string? Username, string? AvatarUrl);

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
        IQueryable<Comment> topLevel = all.Where(comment => comment.ParentId == null);
        int total = await topLevel.CountAsync(cancellationToken);
        int count = await all.CountAsync(cancellationToken);

        List<CommentDetails> comments = await topLevel
            .OrderByDescending(comment => comment.PublishedAt)
            .ThenByDescending(comment => comment.Id)
            .Skip(Paging.Offset(page, PageSize))
            .Take(PageSize)
            .Select(Expressions.ToCommentDetails)
            .ToListAsync(cancellationToken);
        List<int> ids = comments.Select(comment => comment.Id).ToList();

        // One small query per thread, as a page can't be cut from each group in a single one.
        List<CommentDetails> replies = [];
        foreach (int id in ids)
        {
            replies.AddRange(await all
                .Where(comment => comment.ParentId == id)
                .OrderBy(comment => comment.PublishedAt)
                .ThenBy(comment => comment.Id)
                .Take(ReplyPageSize)
                .Select(Expressions.ToCommentDetails)
                .ToListAsync(cancellationToken));
        }

        replies = await WithReplyToAuthorAsync(all, replies, cancellationToken);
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
        return new CommentPage(threads, total, count);
    }

    /// <summary>A page of a top-level comment's replies, oldest first, after the first skip of them.</summary>
    public async Task<List<CommentDetails>> GetRepliesAsync(CommentTarget target, int targetId, int parentId, int skip, CurrentUser? user, CancellationToken cancellationToken)
    {
        List<CommentDetails> replies = await GetCommentsForTarget(target, targetId)
            .Where(comment => comment.ParentId == parentId)
            .OrderBy(comment => comment.PublishedAt)
            .ThenBy(comment => comment.Id)
            .Skip(skip)
            .Take(ReplyPageSize)
            .Select(Expressions.ToCommentDetails)
            .ToListAsync(cancellationToken);
        replies = await WithReplyToAuthorAsync(GetCommentsForTarget(target, targetId), replies, cancellationToken);
        return replies.Select(reply => WithEditAndDeleteFlags(reply, user)).ToList();
    }

    /// <summary>Null when the target has no such comment.</summary>
    public async Task<CommentDetails?> GetAsync(CommentTarget target, int targetId, int id, CurrentUser? user, CancellationToken cancellationToken)
    {
        IQueryable<Comment> all = GetCommentsForTarget(target, targetId);
        CommentDetails? details = await all
            .Where(comment => comment.Id == id)
            .Select(Expressions.ToCommentDetails)
            .SingleOrDefaultAsync(cancellationToken);
        if (details is null)
        {
            return null;
        }

        return WithEditAndDeleteFlags((await WithReplyToAuthorAsync(all, [details], cancellationToken))[0], user);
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

    /// <summary>Fills in who each reply answers.</summary>
    private static async Task<List<CommentDetails>> WithReplyToAuthorAsync(IQueryable<Comment> all, List<CommentDetails> comments, CancellationToken cancellationToken)
    {
        List<int> ids = comments.Where(comment => comment.ReplyToId != null).Select(comment => comment.ReplyToId!.Value).Distinct().ToList();
        if (ids.Count == 0)
        {
            return comments;
        }

        Dictionary<int, Answered> answered = (await all
            .Where(comment => ids.Contains(comment.Id))
            .Select(comment => new Answered(comment.Id, comment.AuthorId, comment.Author.Username, comment.Author.AvatarUrl))
            .ToListAsync(cancellationToken))
            .ToDictionary(author => author.Id);
        return comments
            .Select(comment => comment.ReplyToId is int id && answered.TryGetValue(id, out Answered? author)
                ? comment with { ReplyToAuthorId = author.AuthorId, ReplyToAuthor = author.Username, ReplyToAvatarUrl = author.AvatarUrl }
                : comment)
            .ToList();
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
