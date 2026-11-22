namespace Tower.Server.Models.Responses;

/// <summary>This week's vote, on the clips submitted last week.</summary>
/// <param name="EndsAt">When voting closes, along with this week's submissions, and the next round opens.</param>
/// <param name="ClipCount">How many clips the round has, so an empty round can be told from a queue the user has finished.</param>
/// <param name="Queue">
/// What the user has yet to rate or report, shuffled, leaving out their own clip. Everything in the round for someone signed out.
/// </param>
public record ClipQueue(DateTimeOffset EndsAt, int ClipCount, List<ClipSummary> Queue);
