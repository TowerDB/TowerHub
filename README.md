# Tower

The Arkheron database and community hub.

**Status:** scaffold only. The site has a header, a footer and a blank home page; the API has one health-check endpoint. No features yet.

The [original prototype](https://bogrodnik.github.io/Tower/) is the visual reference for colors, layout and overall feel. This repo is a fresh build on a production stack, not a port of the prototype's code.

## Stack

| Layer    | Technology                                                           |
| -------- | -------------------------------------------------------------------- |
| Client   | React 19 (JavaScript), Vite, MUI 9, React Router 8                   |
| API      | ASP.NET Core Web API on .NET 10, EF Core with Npgsql                 |
| Database | PostgreSQL 18; the schema is plain SQL scripts, applied by DbUp       |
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

# 2. Apply the database scripts
dotnet run --project Database

# 3. Start the API on http://localhost:5080
dotnet run --project Server

# 4. In a second terminal, start the client on http://localhost:5173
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
    components/          Reusable UI: Layout, Header, Footer, ThemeProvider
    pages/               One component per route (HomePage)
    utilities/           Theme, hooks and helpers (theme.js, useTheme.js)
Database/                C# console app that applies the SQL scripts to Postgres
  enums/                 CREATE TYPE ... AS ENUM scripts
  tables/                CREATE TABLE / ALTER TABLE scripts
Server/                  ASP.NET Core Web API
  controllers/           HTTP endpoints, kept thin
  models/                Entity classes (one per table) and request/response models
  accessors/             Data access: TowerDbContext and query classes
  utilities/             Shared helpers
Tests/                   NUnit tests for the API, run against a real Postgres in Docker
compose.yaml             Local Postgres container
Dockerfile               Production container: API, built client and migrator
Tower.slnx               .NET solution (Database, Server, Tests)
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
| `dotnet run --project Database` | Apply any new SQL scripts                     |
| `dotnet test`                   | Run the NUnit tests (Docker must be running)  |
| `dotnet format`                 | Format C# according to `.editorconfig`        |

## Changing the database

The schema is defined by the SQL files in `Database/`, not by C# code.

1. Add a new script named `NNNN_description.sql`, using the next number in that folder:
   - `Database/enums/0001_create_item_rarity.sql` for a Postgres enum type
   - `Database/tables/0001_create_items.sql` for a table, or a later `ALTER TABLE` change
2. Run `dotnet run --project Database`. Only scripts that haven't run yet are applied, and each one is recorded in the `schema_versions` table.
3. Add or update the matching entity class in `Server/models` and its `DbSet` in `Server/accessors/TowerDbContext.cs`.

Scripts run in name order: everything in `enums/` first, then everything in `tables/`.

**Never edit a script once it has been merged.** It has already run against other databases and won't run again. Write a new script that makes the change instead.

## Theme

The site is dark mode only and uses the prototype's palette. The theme lives in `Client/src/utilities/theme.js`. Components read it through the `useTheme` hook in `Client/src/utilities/useTheme.js` or through MUI's `sx` prop.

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
| `ConnectionStrings__Tower` | Always                | Postgres connection string, also read by the Database tool  |
| `PORT`                     | Railway               | Set to `8080`, the port the container listens on            |
| `ASPNETCORE_ENVIRONMENT`   | No                    | Defaults to `Production` in the container                   |

**Client variables:** Vite compiles any `VITE_*` variable into the JavaScript at build time, so anyone using the site can read it. Never put a secret in one. The client doesn't need any yet, because it calls the API at relative `/api` paths.

## Deployment

The `Dockerfile` builds a single container. The API serves the built client, so the site and the API share one address. Postgres is not in this container; it runs as its own service. The image does include the migrator from `Database/` at `/app/migrator`, which applies new SQL scripts to that database and then exits.

To run the container locally against the compose database, first apply the scripts with `dotnet run --project Database`, then:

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
   - **Pre-deploy command:** `dotnet /app/migrator/Tower.Database.dll`. This applies new SQL scripts before each release. If a script fails, the deploy stops.
   - **Healthcheck path:** `/api/health`
   - **Wait for CI:** on, so a commit deploys only after the GitHub Actions checks pass.
5. Under **Networking**, generate a domain using port `8080`.

## Continuous integration

`.github/workflows/ci.yml` runs on every pull request and on every push to `main`:

- **Client:** lint (which includes formatting), tests, build
- **Server:** format check, build with warnings treated as errors, tests
