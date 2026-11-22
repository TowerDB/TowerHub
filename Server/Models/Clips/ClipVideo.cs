using Tower.Server.Enums;

namespace Tower.Server.Models.Clips;

/// <summary>Which video a clip's link is, however the link was written.</summary>
public record ClipVideo(ClipPlatform Platform, string VideoId);
