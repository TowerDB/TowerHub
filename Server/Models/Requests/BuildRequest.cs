using System.ComponentModel.DataAnnotations;
using Tower.Server.Enums;

namespace Tower.Server.Models.Requests;

/// <summary>A build to publish, or a build's new contents. The server trims the name and summary before saving them.</summary>
/// <param name="Summary">Plain text, not Markdown.</param>
/// <param name="CrownSlug">Each item is named by its slug, and must be in that slot and in the game.</param>
/// <param name="Tags">Null for none. A tag given twice counts once.</param>
public record BuildRequest(
    // Required also turns away a field that's only whitespace.
    [Required(ErrorMessage = BuildRequest.NameRule)]
    [StringLength(BuildRequest.MaxNameLength, ErrorMessage = BuildRequest.NameRule)]
    string Name,
    [Required(ErrorMessage = BuildRequest.SummaryRule)]
    [StringLength(BuildRequest.MaxSummaryLength, ErrorMessage = BuildRequest.SummaryRule)]
    string Summary,
    [Required(ErrorMessage = "Choose a crown.")]
    string CrownSlug,
    [Required(ErrorMessage = "Choose an amulet.")]
    string AmuletSlug,
    [Required(ErrorMessage = "Choose two weapons.")]
    string FirstWeaponSlug,
    [Required(ErrorMessage = "Choose two weapons.")]
    string SecondWeaponSlug,
    [Required(ErrorMessage = "Choose an anchor.")]
    string AnchorSlug,
    [Required(ErrorMessage = "Choose a healing consumable.")]
    string ConsumableSlug,
    [MaxLength(BuildRequest.MaxTags, ErrorMessage = BuildRequest.TagsRule)]
    List<Tag>? Tags)
{
    /// <summary>The client's build editor caps the name at the same length.</summary>
    public const int MaxNameLength = 60;
    /// <summary>The client's build editor caps the summary at the same length.</summary>
    public const int MaxSummaryLength = 2000;
    /// <summary>The client's build editor allows the same number.</summary>
    public const int MaxTags = 3;
    public const string NameRule = "A name is 1 to 60 characters.";
    public const string SummaryRule = "A summary is 1 to 2000 characters.";
    public const string TagsRule = "A build has at most 3 tags.";
}
