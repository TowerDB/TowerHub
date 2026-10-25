namespace Tower.Server.Models.Responses;

/// <summary>What deleting a comment removed.</summary>
/// <param name="Removed">How many comments are gone: the comment and every reply that answered it, and theirs in turn.</param>
public record CommentRemoval(int Removed);
