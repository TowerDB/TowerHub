using Npgsql;

namespace Tower.Server.Utilities.Extensions;

public static class DatabaseExceptionExtensions
{
    /// <summary>Whether a unique index or key refused the write, as when a racing request got in first. Covers SaveChanges and ExecuteUpdate.</summary>
    public static bool IsUniqueViolation(this Exception exception)
    {
        return IsPostgresError(exception, PostgresErrorCodes.UniqueViolation);
    }

    /// <summary>Whether a row the write points at is gone, as when it was deleted mid-request.</summary>
    public static bool IsForeignKeyViolation(this Exception exception)
    {
        return IsPostgresError(exception, PostgresErrorCodes.ForeignKeyViolation);
    }

    private static bool IsPostgresError(Exception exception, string sqlState)
    {
        PostgresException? postgres = exception as PostgresException ?? exception.InnerException as PostgresException;
        return postgres?.SqlState == sqlState;
    }
}
