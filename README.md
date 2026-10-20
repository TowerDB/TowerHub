# Tower

The Arkheron database and community hub.

**Status:** early. The site has a header, a footer, an eternals page, a privacy policy and blank placeholders for the home page and the rest of the routes; the API has a health check, `GET /api/eternals` and `GET /api/eternals/{slug}`, plus `/robots.txt` and a `/sitemap.xml` for search engines. The database has the core data model (eternals, items and abilities, versioned by patch), and `Database/Seed.sql` loads the game data for patch 0.23.0, with the history of each eternal and item back to 0.16.0 from the patch notes. The API keeps the game data in memory and imports each new build of the Arkheron API as a patch (see [Game data updates](#game-data-updates)).

The [original prototype](https://bogrodnik.github.io/Tower/) is the visual reference for colors, layout and overall feel. This repo is a fresh build on a production stack, not a port of the prototype's code.

## Stack

| Layer    | Technology                                                           |
| -------- | -------------------------------------------------------------------- |
| Client   | React 19 (JavaScript), Vite, MUI 9, React Router 8                   |
| API      | ASP.NET Core Web API on .NET 10, EF Core with Npgsql                 |
| Database | PostgreSQL 18; the schema is plain SQL scripts, applied by hand       |
| Tests    | Vitest + Testing Library (client), NUnit + Testcontainers (API)      |
| CI       | GitHub Actions                                                       |

## Prerequisites

- [Node.js 24](https://nodejs.org/) (see `Client/.nvmrc`)
- [.NET 10 SDK](https://dotnet.microsoft.com/download)
- [Docker Desktop](https://www.docker.com/products/docker-desktop/), which runs Postgres locally and in the API tests

## Getting started

```sh
# 1. Start Postgres on localhost:5432
docker compose up -d

# 2. Create the schema (see "Changing the database" for the order)
docker compose exec -T db psql -U tower -d tower -v ON_ERROR_STOP=1 < Database/Enums/ItemSlot.sql

# 3. Load the game data
docker compose exec -T db psql -U tower -d tower -v ON_ERROR_STOP=1 < Database/Seed.sql

# 4. Start the API on http://localhost:5080
dotnet run --project Server

# 5. In a second terminal, start the client on http://localhost:5173
cd Client
npm install
npm run dev
```

Open http://localhost:5173. In development the client forwards every `/api/...` request to the API, so http://localhost:5173/api/health should respond `Healthy`.

To stop Postgres, run `docker compose down`. Add `-v` to also delete its data.

## Project structure

```
Client/                  React app
  src/
    assets/              Images, icons and other files imported by components
    components/          Reusable UI: Layout, Header, Footer, EternalThumbnail, ToastProvider, ...
      skeletons/         Reusable loading placeholders, such as CardSkeleton
    pages/               One component per route (HomePage, EternalsPage, ...)
    utilities/           Theme and helpers (theme.js), plus hooks/ (useTheme.js, useApi.js, useToast.js)
Database/                SQL that defines the schema, applied by hand
  Enums/                 One CREATE TYPE ... AS ENUM per file, named after the type
  Tables/                One CREATE TABLE per file, named after the table
  Views/                 One CREATE OR REPLACE VIEW per file, named after the view
  Seed.sql               Initial game data, run once on an empty database
Server/                  ASP.NET Core Web API
  Controllers/           HTTP endpoints, kept thin
  Models/
    Entities/            Entity classes, one per table or view
    Responses/           What the API returns
    Arkheron/            What the Arkheron API returns
  Enums/                 C# enums that match the Postgres enum types
  Accessors/             Query classes, one per kind of game data
  Utilities/             TowerDbContext, shared projections and query extensions
    Cache/               The in-memory game data and the import of new builds from the Arkheron API
Tests/                   NUnit tests for the API, run against a real Postgres in Docker
compose.yaml             Local Postgres container
Dockerfile               Production container: API and built client
Tower.slnx               .NET solution (Server, Tests)
```

## Common commands

Client, from `Client/`:

| Command                | What it does                                    |
| ---------------------- | ----------------------------------------------- |
| `npm run dev`          | Dev server with hot reload                      |
| `npm test`             | Run tests once (`npm run test:watch` to watch)  |
| `npm run lint`         | Check code and formatting with ESLint           |
| `npm run lint:fix`     | Fix whatever ESLint can fix automatically       |
| `npm run build`        | Production build into `Client/dist`             |

.NET, from the repo root:

| Command                         | What it does                                  |
| ------------------------------- | --------------------------------------------- |
| `dotnet run --project Server`   | Run the API                                   |
| `dotnet test`                   | Run the NUnit tests (Docker must be running)  |
| `dotnet format`                 | Format C# according to `.editorconfig`        |

## Changing the database

The schema is defined by the SQL files in `Database/`, not by C# code. There's no migrator: each file holds the current definition of one enum type, table or view, and changes are applied to each database by hand.

- **New enum, table or view:** add `Database/Enums/<TypeName>.sql`, `Database/Tables/<TableName>.sql` or `Database/Views/<ViewName>.sql`, then run it.
- **Change to a view:** edit its file and rerun it. It's a `create or replace view`, so the file is its own `ALTER`.
- **Change to an existing one:** edit its file so it stays the current definition, then run the matching `ALTER` against each database.
- In both cases, add or update the entity class in `Server/models` and its `DbSet` in `Server/Accessors/TowerDbContext.cs`.

To build a database from scratch, run every script in `Enums/` first, then the scripts in `Tables/`, each after any table it references, then the scripts in `Views/`. To run one against the local database:

```sh
docker compose exec -T db psql -U tower -d tower -v ON_ERROR_STOP=1 < Database/Tables/Patches.sql
```

The tests build their database the same way, working out the table order from each script's `references`. That's why a table script must create only its own table and be named after it.

Names are PascalCase, so they must be double-quoted in SQL: `select "Name" from "Items"`.

## Game data updates

The game data comes from the [Arkheron API](https://api.arkheron.net/items/index.json). The cache goes cold 4 hours after it last checked, and the next request that needs game data reads `items/index.json`. Nothing checks on a timer. If its `version` isn't in `Patches` yet, it downloads `items/en-US.json` and records the build as a patch named after that version:

- An eternal, item or ability gets a new version only if the build changed something the Arkheron API supplies.
- What the Arkheron API doesn't have carries over from the previous version: damage text, upgrade effects, eternal titles and lore, and whether each is in the game. Glossary definitions are never changed.
- New eternals and items start out of the game, with no damage text. The log lists them so they can be filled in.

Game data is cached in memory and only reloaded after an import, so edits made straight to the database show after the app restarts.

Run `Database/Seed.sql` before the API first starts against a new database. Otherwise the API imports the build itself, without the damage text, titles and other curated data the seed has.

## Theme

The site is dark mode only and uses the prototype's palette. The theme lives in `Client/src/utilities/theme.js`. Components read it through the `useTheme` hook in `Client/src/utilities/hooks/useTheme.js` or through MUI's `sx` prop.

| Role                    | Color     |
| ----------------------- | --------- |
| Page background         | `#05070d` |
| Surfaces (cards, menus) | `#0b0e17` |
| Primary (teal)          | `#2ec9c0` |
| Secondary (gold)        | `#d4af5a` |
| Error (red)             | `#e6425a` |
| Text                    | `#eef2fb` |
| Secondary text          | `#a9b4c9` |
| Muted text              | `#6c7690` |

Headings use **Rajdhani** and body text uses **Inter**. Both are bundled with the app, so they look the same on every device.

The layout is mobile first: styles target phones by default and add changes for wider screens. See `CLAUDE.md` for the full styling rules.

## Configuration

The API reads its settings through .NET's configuration system, not a `.env` file. Each source overrides the ones before it:

1. `Server/appsettings.json`: shared defaults.
2. `Server/appsettings.Development.json`: local development only. It holds the local Docker database credentials and never real secrets. It isn't copied into the container.
3. User secrets (`dotnet user-secrets set "Key" "value" --project Server`): real secrets on your own machine, such as API keys, stored outside the repo.
4. Environment variables: production values, set in Railway.

A JSON setting like `ConnectionStrings:Tower` becomes the environment variable `ConnectionStrings__Tower`, with a double underscore for each level of nesting.

| Variable                   | Needed                | Notes                                                       |
| -------------------------- | --------------------- | ----------------------------------------------------------- |
| `ConnectionStrings__Tower` | Always                | Postgres connection string                                  |
| `PORT`                     | Railway               | Set to `8080`, the port the container listens on            |
| `ASPNETCORE_ENVIRONMENT`   | No                    | Defaults to `Production` in the container                   |
| `Arkheron__BaseUrl`        | No                    | Defaults to `https://api.arkheron.net/`                     |

**Client variables:** Vite compiles any `VITE_*` variable into the JavaScript at build time, so anyone using the site can read it. Never put a secret in one. The client doesn't need any yet, because it calls the API at relative `/api` paths.

## Deployment

The `Dockerfile` builds a single container. The API serves the built client, so the site and the API share one address. Postgres is not in this container; it runs as its own service. Schema changes aren't part of a deploy: apply them to the database by hand before deploying code that needs them.

To run the container locally against the compose database, first create the schema (see [Changing the database](#changing-the-database)), then:

```sh
docker build -t tower .
docker run --rm -p 8080:8080 -e ConnectionStrings__Tower="Host=host.docker.internal;Port=5432;Database=tower;Username=tower;Password=tower_dev" tower
```

Then open http://localhost:8080.

### Railway

1. Add a PostgreSQL service to the project. Under its **Settings → Networking**, make sure it has no public networking (no TCP proxy). The app reaches it over Railway's private network, which isn't reachable from the internet.
2. Add a service from this GitHub repo. Railway detects the `Dockerfile` and builds with it.
3. In the app service's **Variables**, add the following. If your Postgres service has a different name, replace `Postgres`:

   ```
   ConnectionStrings__Tower=Host=${{Postgres.RAILWAY_PRIVATE_DOMAIN}};Port=5432;Database=${{Postgres.PGDATABASE}};Username=${{Postgres.PGUSER}};Password=${{Postgres.PGPASSWORD}}
   PORT=8080
   ```

   `RAILWAY_PRIVATE_DOMAIN` is the database's private-network address, so the connection never leaves Railway's internal network. Don't use `DATABASE_URL` here: Npgsql doesn't accept the `postgresql://` URL format.

4. In the app service's **Settings**:
   - **Healthcheck path:** `/api/health`
   - **Wait for CI:** on, so a commit deploys only after the GitHub Actions checks pass.
5. Under **Networking**, generate a domain using port `8080`.

## Continuous integration

`.github/workflows/ci.yml` runs on every pull request and on every push to `main`:

- **Client:** lint (which includes formatting), tests, build
- **Server:** format check, build with warnings treated as errors, tests
