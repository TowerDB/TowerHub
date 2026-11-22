using Tower.Server.Enums;
using Tower.Server.Models.Guides;
using Tower.Server.Utilities;

namespace Tower.Server.Models.Responses;

/// <summary>
/// The signed-in user. Read fresh on each request, so a new role or a ban applies at once. A banned user only reads:
/// ratings and reports need no more than not being banned, so they check <see cref="IsBanned"/> itself.
/// </summary>
/// <param name="Username">Null until the user chooses one.</param>
/// <param name="Badge">The badge they show beside their name, if any.</param>
/// <param name="Badges">Every badge they have earned, in the order of their ids, to choose the one to show from.</param>
/// <param name="AvatarUrl">On Discord's image servers, or Steam's until a user from then signs in again. Null for TowerHub's own accounts.</param>
public record CurrentUser(int Id, string? Username, string? AvatarUrl, Role Role, BadgeSummary? Badge, List<BadgeSummary> Badges, bool IsBanned)
{
    /// <summary>
    /// An admin who isn't banned: they post TowerHub's own news (as TowerHub Official, so no username is needed), review
    /// reports and ban users. UserAccessor decides who can be banned: never an admin.
    /// </summary>
    public bool IsAdmin()
    {
        return !IsBanned && Role == Role.Admin;
    }

    /// <summary>Anyone with a username publishes builds and comments, unless they're banned. The username is the byline.</summary>
    public bool CanPublish()
    {
        return !IsBanned && Username is not null;
    }

    /// <summary>A user edits and deletes their own builds and deletes their own comments, and an admin anyone's, unless they're banned.</summary>
    public bool CanManage(int authorId)
    {
        return !IsBanned && (Role == Role.Admin || authorId == Id);
    }

    /// <summary>Anyone who can publish writes community guides, and only an admin the General and Eternal ones.</summary>
    public bool CanWriteGuide(GuideCategory category)
    {
        return CanPublish() && (category == GuideCategory.Community || Role == Role.Admin);
    }

    /// <summary>Whether the Markdown has images or links off this site, which only a creator or an admin saves in a build or a community guide. The one saving counts, not the author.</summary>
    public bool IsRestrictedFrom(string markdown)
    {
        return Role < Role.Creator && RichMarkdown.IsIn(markdown);
    }

    /// <summary>General and Eternal guides have no limit on their Markdown, whoever an admin made their author.</summary>
    public bool IsRestrictedFromGuideBody(GuideCategory category, string body)
    {
        return category == GuideCategory.Community && IsRestrictedFrom(body);
    }

    /// <summary>A user edits their own guides and an admin anyone's, unless they're banned. A draft is only its author's.</summary>
    public bool CanEditGuide(GuideOwner guide)
    {
        return guide.IsPublished ? CanManage(guide.AuthorId) : !IsBanned && guide.AuthorId == Id;
    }

    /// <summary>Whoever can edit a community guide or a draft can delete it, but only an admin deletes a published General or Eternal guide.</summary>
    public bool CanDeleteGuide(GuideOwner guide)
    {
        return guide.Category == GuideCategory.Community || !guide.IsPublished ? CanEditGuide(guide) : IsAdmin();
    }

    /// <summary>Only a comment's author edits it, and not while banned.</summary>
    public bool CanEditComment(int authorId)
    {
        return CanPublish() && authorId == Id;
    }
}
