namespace Tower.Server.Models.Clips;

/// <summary>What decides who can rate a clip: never its submitter, and only while its week's round is open.</summary>
public record ClipOwner(int SubmitterId, DateOnly Week);
