using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage;

namespace Tower.Server.Utilities.Cache;

/// <summary>Lets one replica at a time run an import, with a Postgres advisory lock held by the import's transaction.</summary>
public static class ImportLock
{
    public const long Arkheron = 1;
    public const long Steam = 2;

    /// <summary>Waits for the lock in a transaction it starts, which the caller commits. Null when already in one (tests): the lock lasts as long as it.</summary>
    public static async Task<IDbContextTransaction?> TakeAsync(TowerDbContext db, long key, CancellationToken cancellationToken)
    {
        IDbContextTransaction? transaction = db.Database.CurrentTransaction is null
            ? await db.Database.BeginTransactionAsync(cancellationToken)
            : null;
        await db.Database.ExecuteSqlAsync($"select pg_advisory_xact_lock({key})", cancellationToken);
        return transaction;
    }
}
