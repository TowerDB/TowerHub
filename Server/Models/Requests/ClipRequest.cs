using System.ComponentModel.DataAnnotations;

namespace Tower.Server.Models.Requests;

/// <summary>A clip to submit for this week, replacing the user's earlier one. The server trims the title before saving it.</summary>
/// <param name="Title">Plain text.</param>
/// <param name="Link">The clip's address on YouTube, Twitch or Medal, in any form the platform shares it in.</param>
public record ClipRequest(
    // Required also turns away a title that's only whitespace.
    [Required(ErrorMessage = ClipRequest.TitleRule)]
    [StringLength(ClipRequest.MaxTitleLength, ErrorMessage = ClipRequest.TitleRule)]
    string Title,
    [Required(ErrorMessage = ClipRequest.LinkRule)]
    [StringLength(ClipRequest.MaxLinkLength, ErrorMessage = ClipRequest.LinkRule)]
    string Link)
{
    /// <summary>The database checks the same length, and the client's title box caps it too.</summary>
    public const int MinTitleLength = 3;
    public const int MaxTitleLength = 50;
    public const string TitleRule = "A title is 3 to 50 characters.";
    public const int MaxLinkLength = 500;
    public const string LinkRule = "That isn't a link to a YouTube video, a Twitch clip or a Medal clip.";
}
