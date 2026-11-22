using Tower.Server.Enums;

namespace Tower.Server.Models.Responses;

/// <summary>A clip as anyone sees it.</summary>
/// <param name="VideoId">The platform's id for the video, which the client builds the player from.</param>
/// <param name="SubmitterBadge">Shown beside the submitter's name.</param>
public record ClipSummary(int Id, string Title, ClipPlatform Platform, string VideoId, int SubmitterId, string Submitter, BadgeSummary? SubmitterBadge);
