namespace Tower.Server.Models.Responses;

/// <summary>How a guide or build is rated.</summary>
/// <param name="Average">Null until someone rates it.</param>
/// <param name="Count">How many users rated it.</param>
/// <param name="Mine">The signed-in user's rating. Null when they haven't rated it, or no one is signed in.</param>
/// <param name="CanRate">Whether the signed-in user can rate it: not banned, and not its author.</param>
public record RatingSummary(double? Average, int Count, short? Mine, bool CanRate);
