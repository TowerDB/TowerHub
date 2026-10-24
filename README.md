# Tower

The Arkheron database and community hub.

**Status:** early. The site has a header, a footer, an eternals page and blank placeholders for the home page and the rest of the routes; the API has a health check, `GET /api/eternals`, `GET /api/eternals/{slug}` and `GET /api/eternals/{slug}/changelog` (what each patch changed, derived from the versions), plus `/robots.txt` and a `/sitemap.xml` for search engines. The database has the core data model (eternals, items and abilities, versioned by patch), and a seed migration loads the game data for patch 0.23.0, with the history of each eternal and item back to 0.16.0 from the patch notes. The API keeps the game data in memory and imports each new build of the Arkheron API as a patch (see [Game data updates](#game-data-updates)).

The [original prototype](https://bogrodnik.github.io/Tower/) is the visual reference for colors, layout and overall feel. This repo is a fresh build on a production stack, not a port of the prototype's code.

## Stack

| Layer    | Technology                                                           |
| -------- | -------------------------------------------------------------------- |
| Client   | React 19 (JavaScript), Vite, MUI 9, React Router 8                   |
| API      | ASP.NET Core Web API on .NET 10, EF Core with Npgsql                 |
| Database | PostgreSQL 18; the schema is versioned SQL migrations, run by Flyway |
| Tests    | Vitest + Testing Library (client), NUnit + Testcontainers (API)      |
| CI       | GitHub Actions                                                       |

## Prerequisites

- [Node.js 24](https://nodejs.org/) (see `Client/.nvmrc`)
- [.NET 10 SDK](https://dotnet.microsoft.com/download)
- [Docker Desktop](https://www.docker.com/products/docker-desktop/), which runs Postgres locally and in the API tests

## Getting started

```sh
# 1. Start Postgres on localhost:5432. Flyway then creates the schema and loads the game data
docker compose up -d

# 2. Start the API on http://localhost:5080
dotnet run --project Server

# 3. In a second terminal, start the client on http://localhost:5173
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
Database/
  Migrations/            Flyway migrations: the schema (V1) and the game data (V2)
  Dockerfile             Flyway image that applies them; Railway runs it as its own service
Server/                  ASP.NET Core Web API
  Controllers/           HTTP endpoints, kept thin
  Models/
    Entities/            Entity classes, one per table or view
    Responses/           What the API returns
    Arkheron/            What the Arkheron API returns
    Steam/               What Steam's news API returns
  Enums/                 C# enums that match the Postgres enum types
  Accessors/             Query classes, one per kind of game data
  Utilities/             TowerDbContext, shared projections and query extensions
    Cache/               The in-memory game data and the import of new builds from the Arkheron API
    News/                The import of Arkheron's announcements from Steam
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

The schema is defined by the versioned SQL files in `Database/Migrations/`, not by C# code. [Flyway](https://documentation.red-gate.com/flyway) applies the ones a database hasn't had yet, in version order, each in its own transaction, and records them in its `flyway_schema_history` table. It also refuses to continue if an applied file has been edited. The API never migrates. Locally, `docker compose up -d` applies them, and `docker compose run --rm migrate` applies new ones. On Railway, a separate service runs Flyway on each deploy (see [Railway](#railway)).

- **Any schema change:** add the next numbered file, such as `Database/Migrations/V3__AddNewsSlug.sql` (`V`, the next version number, two underscores, a description), with the `ALTER`, `CREATE` or `create or replace view`. Never edit one that has shipped.
- Add or update the entity class in `Server/Models` and its `DbSet` in `Server/Utilities/TowerDbContext.cs`.
- The old version of the API keeps serving while a deploy migrates, so write each migration to work with both versions of the code. Drop or rename a column in a later migration, after the code that stopped using it has shipped.

`V1__Initial.sql` is the schema, and `V2__Seed.sql` loads the game data (patch 0.23.0, with history back to 0.16.0). The tests build their database with the migrations but leave the seed out, because most tests start empty and load it themselves.

To start over locally, run `docker compose down -v`, then `docker compose up -d` again.

Names are PascalCase, so they must be double-quoted in SQL: `select "Name" from "Items"`.

## Game data updates

The game data comes from the [Arkheron API](https://api.arkheron.net/items/index.json). The cache goes cold 4 hours after it last checked, and the next request that needs game data reads `items/index.json`. Nothing checks on a timer. If its `version` isn't in `Patches` yet, it downloads `items/en-US.json` and records the build as a patch named after that version:

- An eternal, item or ability gets a new version only if the build changed something the Arkheron API supplies.
- What the Arkheron API doesn't have carries over from the previous version: damage text, upgrade effects, eternal titles and lore, and whether each is in the game. Glossary definitions are never changed.
- New eternals and items start out of the game, with no damage text. The log lists them so they can be filled in.

Game data is cached in memory and only reloaded after an import, so edits made straight to the database show after the app restarts.

The API needs the migrations applied before it first starts against a database. The seed migration holds the damage text, titles and other curated data the importer can't supply, so the importer only ever adds builds newer than 0.23.0.

## News updates

The news page shows Arkheron's announcements from its [Steam community page](https://steamcommunity.com/app/3333850/allnews/), read from Steam's public news API, which needs no key. A request for the news checks Steam once 30 minutes have passed since the last check. Nothing checks on a timer. The check reads back from the newest announcement until it reaches one it already has, so the first one imports them all:

- Each becomes an article by Arkheron Official, one of TowerHub's own accounts. `V1__Initial.sql` adds it and TowerHub Official. Neither has a Steam ID, so no one can sign in to them.
- Its BBCode becomes the Markdown that `MarkdownBody` renders, and its opening text the summary. Patch notes and hotfixes are `PatchNotes`, and everything else is an `Announcement`.
- Cover art isn't in Steam's news API, so each check also reads the latest 100 events from Steam's community hub page for their images. Older announcements have none, and a failed read imports the articles without art.
- An announcement read again takes any edits made on Steam, but keeps its slug.

If Steam can't be reached, the news page shows what's already imported, and the next check is 30 minutes later.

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
| `AllowedHosts`             | No                    | Defaults to `towerhub.io;healthcheck.railway.app;localhost`. Set it only to allow another host, such as a Railway-generated domain |
| `Cache__Builds__Capacity`  | No                    | How many recently read builds the in-memory cache holds. Defaults to `20` |
| `Cache__Guides__Capacity`  | No                    | How many recently read guides the cache holds. Defaults to `10` |
| `Cache__News__Capacity`    | No                    | How many recently read news articles the cache holds. Defaults to `10` |
| `Cache__Builds__LifetimeHours` | No                | How long a cached build lives, in hours. Defaults to `8` |
| `Cache__Guides__LifetimeHours` | No                | How long a cached guide lives, in hours. Defaults to `8` |
| `Cache__News__LifetimeHours`   | No                | How long a cached news article lives, in hours. Defaults to `24` |
| `Steam__ApplicationKey`    | Railway               | Secret. A [Steam Web API key](https://steamcommunity.com/dev/apikey), used to read each user's Steam avatar when they sign in. Without one, sign-in still works, but users have no avatar. Locally, set it with `dotnet user-secrets`. |

**Client variables:** Vite compiles any `VITE_*` variable into the JavaScript at build time, so anyone using the site can read it. Never put a secret in one. The client doesn't need any yet, because it calls the API at relative `/api` paths.

## Deployment

The `Dockerfile` builds a single container. The API serves the built client, so the site and the API share one address. Postgres is not in this container; it runs as its own service. Schema changes ship as migrations, which Flyway applies on each deploy.

To run the container locally against the compose database, create the schema first (`docker compose up -d` does it), then:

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
   - **Config-as-code → Railway Config File:** `/railway.json`. It sets the healthcheck (`/api/health`), the restart policy, and watch paths so only changes to the client, server and `Dockerfile` rebuild the app.
   - **Wait for CI:** on, so a commit deploys only after the GitHub Actions checks pass.
5. Under **Networking**, add the custom domain `towerhub.io` with port `8080`. The API only answers hosts listed in `AllowedHosts`, so the generated `*.up.railway.app` domain gets a 400 unless you add it to that variable.

### Railway migrations

Add one more service to the project for the migrations:

1. Add a service from the same GitHub repo. In its **Settings → Source**, set the **Root Directory** to `/Database`. Railway builds `Database/Dockerfile`, which is the Flyway image with the migrations copied in.
2. In its **Variables**, add (replace `Postgres` if your database service is named differently):

   ```
   FLYWAY_URL=jdbc:postgresql://${{Postgres.RAILWAY_PRIVATE_DOMAIN}}:5432/${{Postgres.PGDATABASE}}
   FLYWAY_USER=${{Postgres.PGUSER}}
   FLYWAY_PASSWORD=${{Postgres.PGPASSWORD}}
   ```

3. In **Settings → Config-as-code → Railway Config File**, enter `/Database/railway.json` (the path doesn't follow the root directory). It sets the watch path to `/Database/**` and the restart policy to On Failure, so a successful run stays stopped and a failed one retries up to 5 times. Give the service no domain.

It rebuilds when files under `Database/` change, runs `flyway migrate` and exits. A stopped service costs nothing. Check its deploy logs for `Successfully applied` after a deploy that adds a migration. Railway doesn't order services, so the app can start before the migration finishes: write each migration to work with the previous version of the code too, and wait for it to finish before relying on new schema.


## Continuous integration

`.github/workflows/ci.yml` runs on every pull request and on every push to `main`:

- **Client:** lint (which includes formatting), tests, build
- **Server:** format check, build with warnings treated as errors, tests
