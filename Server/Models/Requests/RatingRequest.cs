using System.ComponentModel.DataAnnotations;

namespace Tower.Server.Models.Requests;

/// <summary>A rating to set, replacing the user's earlier one.</summary>
/// <param name="Value">1 to 5. A missing value reads as 0, which the range turns away.</param>
public record RatingRequest(
    [Range(RatingRequest.Min, RatingRequest.Max, ErrorMessage = RatingRequest.Rule)]
    short Value)
{
    /// <summary>The database checks the same range, and the client's stars run over it.</summary>
    public const int Min = 1;
    public const int Max = 5;
    public const string Rule = "A rating is 1 to 5.";
}
