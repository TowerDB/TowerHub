using System.ComponentModel.DataAnnotations;

namespace Tower.Server.Models.Requests;

/// <summary>A comment to publish. The server trims the body before saving it.</summary>
/// <param name="Body">Plain text.</param>
/// <param name="ParentId">The comment this replies to. Null for a top-level comment.</param>
public record CommentRequest(
    // Required also turns away a body that's only whitespace.
    [Required(ErrorMessage = CommentRequest.BodyRule)]
    [StringLength(CommentRequest.MaxBodyLength, ErrorMessage = CommentRequest.BodyRule)]
    string Body,
    int? ParentId)
{
    /// <summary>The database checks the same length, and the client's comment box caps it too.</summary>
    public const int MaxBodyLength = 500;
    public const string BodyRule = "A comment is 1 to 500 characters.";
}
