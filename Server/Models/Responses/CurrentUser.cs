using Tower.Server.Enums;

namespace Tower.Server.Models.Responses;

/// <summary>The signed-in user. Read fresh on each request, so a new role or a ban applies at once.</summary>
/// <param name="Username">Null until the user chooses one.</param>
/// <param name="AvatarUrl">On Steam's image servers. Null when the Steam profile couldn't be read.</param>
public record CurrentUser(int Id, string? Username, string? AvatarUrl, Role Role, bool IsBanned)
{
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

    /// <summary>Admins post TowerHub's own news, unless they're banned. It's published as TowerHub Official, so no username is needed.</summary>
    public bool CanPostNews()
    {
        return !IsBanned && Role == Role.Admin;
    }

    /// <summary>Anyone with a username publishes builds, unless they're banned. The username is the build's byline.</summary>
    public bool CanPublishBuilds()
    {
        return !IsBanned && Username is not null;
    }

    /// <summary>A user edits and deletes their own builds, and an admin anyone's, unless they're banned.</summary>
    public bool CanEditBuild(int authorId)
    {
        return !IsBanned && (Role == Role.Admin || authorId == Id);
    }

    /// <summary>Anyone with a username comments, unless they're banned. The username is the comment's byline.</summary>
    public bool CanComment()
    {
        return !IsBanned && Username is not null;
    }

    /// <summary>Only a comment's author edits it, and not while banned.</summary>
    public bool CanEditComment(int authorId)
    {
        return CanComment() && authorId == Id;
    }

    /// <summary>A user deletes their own comments, and an admin anyone's, unless they're banned.</summary>
    public bool CanDeleteComment(int authorId)
    {
        return !IsBanned && (Role == Role.Admin || authorId == Id);
    }

    /// <summary>Anyone rates, unless they're banned. A rating has no byline, so no username is needed.</summary>
    public bool CanRate()
    {
        return !IsBanned;
    }

    /// <summary>Admins ban users, unless they're banned. UserAccessor decides who can be banned: never an admin.</summary>
    public bool CanBan()
    {
        return !IsBanned && Role == Role.Admin;
    }
}
