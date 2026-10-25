using System.ComponentModel.DataAnnotations;

namespace Tower.Server.Models.Requests;

/// <summary>A comment's new body. The server trims it before saving it.</summary>
/// <param name="Body">Plain text.</param>
public record CommentEditRequest(
    [Required(ErrorMessage = CommentRequest.BodyRule)]
    [StringLength(CommentRequest.MaxBodyLength, ErrorMessage = CommentRequest.BodyRule)]
    string Body);
