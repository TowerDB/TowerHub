namespace Tower.Server.Models.Requests;

/// <summary>What to delete along with the ban. Each is kept unless asked for, and a deletion can't be undone.</summary>
/// <param name="DeleteCommentsAndRatings">Their comments, which take the replies under and answering them, and their ratings, clips' included.</param>
/// <param name="DeleteGuidesAndBuilds">Their guides, builds and clips, which take the comments and ratings on them.</param>
public record BanRequest(bool DeleteCommentsAndRatings, bool DeleteGuidesAndBuilds);
