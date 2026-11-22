using System.Text.Json.Serialization;
using Tower.Server.Enums;

namespace Tower.Server.Models.Responses;

/// <summary>What every reported guide, build, comment or clip shows admins. Each kind adds what it's reviewed and acted on by.</summary>
[JsonPolymorphic(TypeDiscriminatorPropertyName = "kind")]
[JsonDerivedType(typeof(ReportedPage), "page")]
[JsonDerivedType(typeof(ReportedComment), "comment")]
[JsonDerivedType(typeof(ReportedClip), "clip")]
public abstract record ReportedContent
{
    public required ReportTarget Target { get; init; }
    /// <summary>The guide's, build's, comment's or clip's Id.</summary>
    public required int Id { get; init; }
    public required int AuthorId { get; init; }
    /// <summary>The author's username, or a clip's submitter's.</summary>
    public required string? Author { get; init; }
    /// <summary>On Discord's image servers, or Steam's until a user from then signs in again. Null for TowerHub's own accounts.</summary>
    public required string? AvatarUrl { get; init; }
    /// <summary>A guide's or clip's title, a build's name or a comment's body.</summary>
    public required string Text { get; init; }
    /// <summary>How many users have reported it since its reports were last dismissed.</summary>
    public required int ReportCount { get; init; }
    public required DateTimeOffset LastReportedAt { get; init; }
}
