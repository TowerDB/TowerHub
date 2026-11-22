using Tower.Server.Models.Entities;
using Tower.Server.Models.Responses;

namespace Tower.Server.Utilities.Extensions;

public static class CommentExtensions
{
    /// <summary>
    /// Projects comments into details, joining the comment each reply answers from the same target's comments so its author
    /// comes in the same query. The edit and delete flags are filled in afterwards.
    /// </summary>
    public static IQueryable<CommentDetails> SelectDetails(this IQueryable<Comment> comments, IQueryable<Comment> all)
    {
        // this syntax is cursed
        // refactor later
        return
            from comment in comments
            join answer in all on (comment.ReplyToId ?? comment.ParentId) equals (int?)answer.Id into answers
            from answered in answers.DefaultIfEmpty()
            select new CommentDetails(
                comment.Id,
                comment.ParentId,
                comment.ReplyToId ?? comment.ParentId,
                answered != null ? answered.AuthorId : null,
                answered != null ? answered.Author.Username : null,
                answered != null ? answered.Author.AvatarUrl : null,
                comment.AuthorId,
                comment.Author.Username,
                comment.Author.DisplayedBadge.ToSummary(),
                comment.Author.AvatarUrl,
                comment.Body,
                comment.PublishedAt,
                comment.UpdatedAt,
                false,
                false);
    }
}
