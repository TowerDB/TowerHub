using Tower.Server.Enums;

namespace Tower.Server.Models.Responses;

/// <summary>A reported clip.</summary>
public record ReportedClip : ReportedContent
{
    /// <summary>Which, with the video, lets admins play the clip.</summary>
    public required ClipPlatform Platform { get; init; }
    public required string VideoId { get; init; }
}
