using Tower.Server.Enums;

namespace Tower.Server.Models.Responses;

/// <summary>One comment.</summary>
/// <param name="ParentId">Null for a top-level comment. Replies sit one level deep, so a parent is always top-level.</param>
/// <param name="ReplyToId">The comment a reply answers, which is its parent unless it answers another reply. Null for a top-level comment.</param>
/// <param name="ReplyToAuthorId">Null when the comment isn't a reply.</param>
/// <param name="ReplyToAuthor">The username of the author of the comment this answers. Null with ReplyToAuthorId.</param>
/// <param name="ReplyToAvatarUrl">Null with ReplyToAuthorId, or when that author's Steam profile couldn't be read.</param>
/// <param name="Author">The author's username.</param>
/// <param name="AuthorRole">Shown beside the author's name.</param>
/// <param name="AvatarUrl">On Steam's image servers. Null when the Steam profile couldn't be read.</param>
/// <param name="Body">Plain text.</param>
/// <param name="UpdatedAt">Null until the comment is edited.</param>
/// <param name="CanEdit">Whether the signed-in user can edit the comment.</param>
/// <param name="CanDelete">Whether the signed-in user can delete the comment.</param>
public record CommentDetails(
    int Id,
    int? ParentId,
    int? ReplyToId,
    int? ReplyToAuthorId,
    string? ReplyToAuthor,
    string? ReplyToAvatarUrl,
    int AuthorId,
    string? Author,
    Role AuthorRole,
    string? AvatarUrl,
    string Body,
    DateTimeOffset PublishedAt,
    DateTimeOffset? UpdatedAt,
    bool CanEdit,
    bool CanDelete);
