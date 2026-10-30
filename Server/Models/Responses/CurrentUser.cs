using Tower.Server.Enums;

namespace Tower.Server.Models.Responses;

/// <summary>
/// The signed-in user. Read fresh on each request, so a new role or a ban applies at once. A banned user only reads:
/// ratings and reports need no more than not being banned, so they check <see cref="IsBanned"/> itself.
/// </summary>
/// <param name="Username">Null until the user chooses one.</param>
/// <param name="AvatarUrl">On Steam's image servers. Null when the Steam profile couldn't be read.</param>
public record CurrentUser(int Id, string? Username, string? AvatarUrl, Role Role, bool IsBanned)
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

    /// <summary>Creators and admins write guides, unless they're banned.</summary>
    public bool CanWrite()
    {
        return !IsBanned && Role >= Role.Creator;
    }

    /// <summary>A user edits and deletes their own guides, and an admin anyone's.</summary>
    public bool CanEdit(int authorId)
    {
        return CanWrite() && (Role == Role.Admin || authorId == Id);
    }

    /// <summary>Only a comment's author edits it, and not while banned.</summary>
    public bool CanEditComment(int authorId)
    {
        return CanPublish() && authorId == Id;
    }
}
