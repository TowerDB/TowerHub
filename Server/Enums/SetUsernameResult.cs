namespace Tower.Server.Enums;

/// <summary>How an attempt to give a user their username ended.</summary>
public enum SetUsernameResult
{
    Set,
    AlreadySet,
    Taken,
}
