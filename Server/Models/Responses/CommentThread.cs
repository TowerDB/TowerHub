namespace Tower.Server.Models.Responses;

/// <summary>A top-level comment with the first of its replies.</summary>
/// <param name="Replies">The oldest replies, up to a page of them. The rest come from the replies endpoint.</param>
/// <param name="ReplyCount">How many replies the comment has in all, deleted ones included.</param>
public record CommentThread(CommentDetails Comment, List<CommentDetails> Replies, int ReplyCount);
