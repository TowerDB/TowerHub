using Tower.Database;

// Usage: dotnet run --project Database [-- "<connection string>"]
// Without an argument it uses ConnectionStrings__Tower, then the local Docker database.
var connectionString = args.FirstOrDefault()
    ?? Environment.GetEnvironmentVariable("ConnectionStrings__Tower")
    ?? DatabaseMigrator.LocalConnectionString;

var result = DatabaseMigrator.Upgrade(connectionString);

return result.Successful ? 0 : 1;
