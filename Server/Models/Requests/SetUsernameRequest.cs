using System.ComponentModel.DataAnnotations;

namespace Tower.Server.Models.Requests;

public record SetUsernameRequest
{
    /// <summary>The client's username dialog checks the same pattern.</summary>
    public const string Pattern = "^[A-Za-z0-9_-]{3,20}$";

    public const string PatternMessage = "A username is 3 to 20 letters, numbers, underscores or hyphens.";

    /// <summary>ASCII only, so it reads the same to everyone and can't imitate another name with look-alike letters.</summary>
    // RegularExpression lets an empty string through.
    [Required]
    [RegularExpression(Pattern, ErrorMessage = PatternMessage)]
    public required string Username { get; init; }
}
