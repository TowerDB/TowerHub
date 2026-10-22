# Wipes the local database with `flyway clean`, then reapplies every migration.
# Local Docker only: it uses the compose.yaml database and never touches a real one.
$ErrorActionPreference = 'Stop'
Set-Location (Split-Path $PSScriptRoot -Parent)

docker compose up -d --wait db
if ($LASTEXITCODE -ne 0) { throw 'Could not start the database.' }

# Flyway refuses to clean unless it's told it's allowed to.
docker compose run --rm -e FLYWAY_CLEAN_DISABLED=false migrate clean
if ($LASTEXITCODE -ne 0) { throw 'flyway clean failed.' }

docker compose run --rm migrate
if ($LASTEXITCODE -ne 0) { throw 'flyway migrate failed.' }
