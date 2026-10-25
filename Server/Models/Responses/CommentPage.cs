namespace Tower.Server.Models.Responses;

/// <summary>One page of a target's top-level comments, newest first.</summary>
/// <param name="Total">How many top-level comments there are across every page.</param>
/// <param name="Count">How many comments the target has, replies included but deleted ones not.</param>
public record CommentPage(List<CommentThread> Items, int Total, int Count);
