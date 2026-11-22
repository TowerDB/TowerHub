using System.ComponentModel.DataAnnotations;

namespace Tower.Server.Models.Requests;

/// <summary>A user's rating of a clip, which is final.</summary>
/// <param name="IsLiked">False for a dislike. Nullable so a missing value is turned away rather than read as a dislike.</param>
public record ClipRatingRequest(
    [Required(ErrorMessage = "Say whether you liked the clip.")]
    bool? IsLiked);
