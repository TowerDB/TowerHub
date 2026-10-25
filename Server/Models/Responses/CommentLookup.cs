namespace Tower.Server.Models.Responses;

/// <summary>What the controller checks about a comment before it edits, deletes or replies to it.</summary>
/// <param name="ParentId">Null for a top-level comment.</param>
public record CommentLookup(int AuthorId, int? ParentId);
