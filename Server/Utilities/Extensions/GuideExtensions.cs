using Tower.Server.Models.Entities;
using Tower.Server.Models.Responses;

namespace Tower.Server.Utilities.Extensions;

public static class GuideExtensions
{
    /// <summary>The slug of a guide whose title has nothing a slug can hold.</summary>
    public const string FallbackSlug = "guide";

    /// <summary>The client's /guides/new and the API's /api/guides/authors and /drafts would hide a guide with one of these.</summary>
    public static readonly string[] ReservedSlugs = ["new", "authors", "drafts"];

    /// <summary>Projects each guide into its summary. The reading time runs once the rows are read, because EF Core can't translate it.</summary>
    public static IQueryable<GuideSummary> SelectSummaries(this IQueryable<Guide> guides)
    {
        return guides.Select(guide => new GuideSummary(
            guide.Id,
            guide.Slug,
            guide.Title,
            guide.Summary,
            // A guide can't be published until its author has a username, and a username is never removed.
            guide.Author.Username!,
            guide.Author.DisplayedBadge.ToSummary(),
            guide.Category,
            guide.PublishedAt,
            guide.UpdatedAt,
            guide.Thumbnail,
            ReadingTime.Minutes(guide.Body)));
    }

    /// <summary>Projects each guide into its details, for no one in particular: what a user can do with it is set once it's read.</summary>
    public static IQueryable<GuideDetails> SelectDetails(this IQueryable<Guide> guides)
    {
        return guides.Select(guide => new GuideDetails(
            guide.Id,
            guide.Slug,
            guide.Title,
            guide.Summary,
            guide.AuthorId,
            guide.Author.Username!,
            guide.Author.DisplayedBadge.ToSummary(),
            guide.Category,
            guide.Template,
            guide.IsPublished,
            guide.PublishedAt,
            guide.UpdatedAt,
            guide.Thumbnail,
            ReadingTime.Minutes(guide.Body),
            guide.Body,
            false,
            false));
    }
}
