namespace Tower.Server.Models.Responses;

/// <summary>One page of results.</summary>
/// <param name="Total">How many results there are across every page.</param>
public record PagedResults<T>(List<T> Items, int Total);
