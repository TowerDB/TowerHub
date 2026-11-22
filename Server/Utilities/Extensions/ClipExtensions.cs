using Tower.Server.Models.Entities;
using Tower.Server.Models.Responses;

namespace Tower.Server.Utilities.Extensions;

public static class ClipExtensions
{
    /// <summary>A clip needs a username to be submitted, and a username never goes back to null.</summary>
    public static IQueryable<ClipSummary> SelectSummaries(this IQueryable<Clip> clips)
    {
        return clips.Select(clip => new ClipSummary(
            clip.Id,
            clip.Title,
            clip.Platform,
            clip.VideoId,
            clip.SubmitterId,
            clip.Submitter.Username!,
            clip.Submitter.DisplayedBadge.ToSummary()));
    }

    /// <summary>Most liked first, and the earliest submitted first among those tied. Dislikes count for nothing.</summary>
    public static IOrderedQueryable<Clip> OrderByLikes(this IQueryable<Clip> clips)
    {
        return clips.OrderByDescending(clip => clip.Ratings.Count(rating => rating.IsLiked)).ThenBy(clip => clip.Id);
    }
}
