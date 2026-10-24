namespace Tower.Server.Enums;

/// <summary>
/// Maps to the "Role" Postgres enum. Member names must match its values exactly.
/// Ordered from least to most trusted, so roles compare with &lt; and &gt;.
/// </summary>
public enum Role
{
    User,
    Creator,
    Admin,
}
