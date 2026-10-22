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
}
