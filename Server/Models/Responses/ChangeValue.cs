namespace Tower.Server.Models.Responses;

/// <summary>A value before and after a patch, as text. Numbers are invariant, such as "1.5", and IsActive is "true" or "false".</summary>
/// <param name="Level">The ability level, or null when the value isn't for one level.</param>
/// <param name="Before">Null when the value was added.</param>
/// <param name="After">Null when the value was removed.</param>
/// <param name="Runs">
/// For set bonuses and upgrade effects, the text word by word, marking what was added and removed, in place of Before and After.
/// </param>
public record ChangeValue(short? Level, string? Before, string? After, List<TextRun>? Runs);
