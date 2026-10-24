using Tower.Server.Enums;
using Tower.Server.Models.Entities;
using Tower.Server.Models.Responses;

namespace Tower.Server.Utilities.Extensions;

public static class GuideExtensions
{
    /// <summary>Projects each guide into its summary. The reading time runs once the rows are read, because EF Core can't translate it.</summary>
    public static IQueryable<GuideSummary> SelectSummaries(this IQueryable<Guide> guides)
    {
        return guides.Select(guide => new GuideSummary(
            guide.Id,
            guide.Title,
            guide.Summary,
            // A guide can't be published until its author has a username, and a username is never removed.
            guide.Author.Username!,
            guide.Eternal == null ? null : new GuideEternal(guide.Eternal.Slug, guide.Eternal.Latest!.Version.Name),
            guide.PublishedAt,
            guide.UpdatedAt,
            ReadingTime.Minutes(guide.Body)));
    }

    /// <summary>Projects each guide into its details, with whether the user can edit it. The user is null when no one is signed in.</summary>
    public static IQueryable<GuideDetails> SelectDetails(this IQueryable<Guide> guides, CurrentUser? user)
    {
        // Worked out before the query, so it compares only the author's Id. CurrentUser.CanEdit says the same.
        bool canEditAny = user is not null && user.CanWrite() && user.Role == Role.Admin;
        int? editorId = user is not null && user.CanWrite() ? user.Id : null;

        return guides.Select(guide => new GuideDetails(
            guide.Id,
            guide.Title,
            guide.Summary,
            guide.AuthorId,
            guide.Author.Username!,
            guide.Eternal == null ? null : new GuideEternal(guide.Eternal.Slug, guide.Eternal.Latest!.Version.Name),
            guide.PublishedAt,
            guide.UpdatedAt,
            ReadingTime.Minutes(guide.Body),
            guide.Body,
            canEditAny || guide.AuthorId == editorId));
    }
}
