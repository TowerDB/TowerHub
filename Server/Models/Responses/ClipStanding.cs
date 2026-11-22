using Tower.Server.Enums;

namespace Tower.Server.Models.Responses;

/// <summary>A clip from the round that closed, with how many liked it.</summary>
/// <param name="VideoId">The platform's id for the video, which the client builds the link from.</param>
/// <param name="SubmitterBadge">Shown beside the submitter's name.</param>
public record ClipStanding(int Id, string Title, ClipPlatform Platform, string VideoId, int SubmitterId, string Submitter, BadgeSummary? SubmitterBadge, int Likes);
