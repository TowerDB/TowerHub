# Tower

Tower is the database and community hub for [Arkheron](https://arkheron.com), live at https://towerhub.io. It has:

- **Game data:** eternals, items and abilities, versioned by patch, with a changelog of what each patch changed.
- **News:** Arkheron's Steam announcements, imported and rendered as Markdown.
- **Community content:** guides (Markdown) and builds, written by signed-in users.
- **Accounts:** Discord sign-in, usernames and profiles.
- **Search** across all of the above, and a `sitemap.xml`.

This README is for contributors. [CLAUDE.md](CLAUDE.md) holds the full coding rules in one place (AI assistants read it too), and you should skim it before your first pull request.

## Contents

- [Stack](#stack)
- [Development setup](#development-setup)
- [Project layout](#project-layout)
- [Architecture](#architecture)
- [Design patterns](#design-patterns)
- [Coding standards](#coding-standards)
- [Testing](#testing)
- [Working on common tasks](#working-on-common-tasks)
- [Configuration](#configuration)
- [Deployment](#deployment)
- [Continuous integration](#continuous-integration)
- [Pull requests](#pull-requests)

## Stack

| Layer    | Technology                                                           |
| -------- | -------------------------------------------------------------------- |
| Client   | React 19 (JavaScript only, no TypeScript), Vite, MUI 9, React Router 8 |
| API      | ASP.NET Core Web API on .NET 10, EF Core with Npgsql                 |
| Database | PostgreSQL 18; versioned SQL migrations applied by Flyway            |
| Tests    | Vitest + Testing Library (client), NUnit + Testcontainers (API)      |
| CI       | GitHub Actions                                                       |
| Hosting  | One container on Railway, with Postgres and Flyway as separate services |

## Development setup

### Prerequisites

- [Node.js 24](https://nodejs.org/) (see `Client/.nvmrc`)
- [.NET 10 SDK](https://dotnet.microsoft.com/download) (`global.json` pins the version)
- [Docker Desktop](https://www.docker.com/products/docker-desktop/). It runs Postgres locally, and the API tests start their own throwaway Postgres container, so Docker must be running to test.

### Run it

```sh
# 1. Postgres on localhost:5432. Flyway then creates the schema and loads the game data
docker compose up -d

# 2. The API on http://localhost:5080
dotnet run --project Server

# 3. In a second terminal, the client on http://localhost:5173
cd Client
npm install
npm run dev
```

Open http://localhost:5173. In development Vite forwards every `/api/...` request to the API, so http://localhost:5173/api/health should respond `Healthy`.

The local database credentials are in `compose.yaml` and `Server/appsettings.Development.json`; they only ever point at your own Docker container.

### Database commands

| Command                              | What it does                                          |
| ------------------------------------ | ----------------------------------------------------- |
| `docker compose up -d`               | Start Postgres and apply any new migrations           |
| `docker compose run --rm migrate`    | Apply new migrations to a running database            |
| `docker compose down`                | Stop Postgres (add `-v` to also delete its data)      |
| `docker compose --profile redis up -d` | Also start Redis on :6379, to try several replicas  |
| `./Database/Reset.ps1`               | Wipe the local database and reapply every migration   |

### Optional: Discord sign-in

The API won't start serving without a Discord application. Create an application in the [Discord Developer Portal](https://discord.com/developers/applications), add `http://localhost:5173/api/auth/discord/callback` under **OAuth2 → Redirects**, and store its client ID and secret outside the repo:

```sh
dotnet user-secrets set "Discord:ClientId" "<client id>" --project Server
dotnet user-secrets set "Discord:ClientSecret" "<client secret>" --project Server
```

### Everyday commands

Client, from `Client/`:

| Command            | What it does                                   |
| ------------------ | ---------------------------------------------- |
| `npm run dev`      | Dev server with hot reload                     |
| `npm test`         | Run the tests once (`npm run test:watch` to watch) |
| `npm run lint`     | ESLint, which also checks formatting           |
| `npm run lint:fix` | Fix whatever ESLint can fix automatically      |
| `npm run build`    | Production build into `Client/dist`            |

Server, from the repo root:

| Command                       | What it does                                        |
| ----------------------------- | --------------------------------------------------- |
| `dotnet run --project Server` | Run the API                                         |
| `dotnet test Tower.slnx`      | Run the NUnit tests (Docker must be running)        |
| `dotnet format Tower.slnx`    | Format C# according to `.editorconfig`              |

### Before you push

Run what CI runs:

```sh
# Client/
npm run lint && npm test && npm run build

# repo root
dotnet format Tower.slnx --verify-no-changes && dotnet build Tower.slnx --warnaserror && dotnet test Tower.slnx
```

## Project layout

```
Client/                      React app
  src/
    assets/                  Images and game art (eternals/{slug}/, items/{slug}/)
    components/              Reusable UI, grouped by area (cards, changelog, markdown, ...)
      skeletons/             Loading placeholders
    pages/                   One folder per area; XxxPage.jsx is the route's component
    utilities/               Theme, API client, helpers
      hooks/                 useApi, useFilters, useTheme, useToast, ...
    routes.js                Route table; every page is loaded through its route's lazy
  public/                    robots.txt, icons
Server/                      ASP.NET Core Web API
  Controllers/               HTTP only: routing, validation, status codes
  Accessors/                 Queries and writes, one class per kind of data
  Models/
    Entities/                One class per table or view
    Responses/               What the API returns (entities are never returned)
    Requests/                What the API accepts
    Arkheron/, Steam/        Payloads from the Arkheron API and Steam's news API
    Histories/, Builds/      Internal shapes for versioned game data and build rows
  Enums/                   C# enums matching the Postgres enum types
  Utilities/
    Cache/                   In-memory caches and the Arkheron and Steam importers
    Changelogs/              Snapshots, diffs and the game timeline behind changelogs
    Auth/                    Discord sign-in
    Extensions/              IQueryable projections and other extensions
    Expressions.cs           Shared projection expressions
    TowerDbContext.cs
  Program.cs                 Service registration and the request pipeline
Database/
  Migrations/                Flyway migrations (V1 schema, V2 seed, then one file per change)
  Dockerfile                 Flyway image that Railway runs as its own service
  Reset.ps1                  Wipe and rebuild the local database
Tests/                       NUnit API tests against a real Postgres in Docker
  Fixtures/Arkheron/         A saved Arkheron build used by the fake API
compose.yaml                 Local Postgres and the Flyway migrate job
Dockerfile                   Production image: the API plus the built client
Tower.slnx                   .NET solution (Server, Tests)
```

Folders are camelCase inside `Client/` (`components/skeletons`) and PascalCase everywhere else (`Server/Utilities/Cache`). C# namespaces follow the folder path, so `Server/Utilities/Cache` is `Tower.Server.Utilities.Cache`.

## Architecture

### The big picture

```
Browser ──► React SPA ──► /api/... ──► Controller ──► Accessor ──► TowerDbContext ──► Postgres
                                           │
                                           └──► GameDataCache (eternals, items, history) in memory
```

In production a single container serves everything: the API serves the built client from `wwwroot`, answers `/api/...` itself (an unknown `/api` route is a 404) and returns `index.html` for any other route so the client router takes over. In development, Vite serves the client and proxies `/api` to the API.

### Server request flow

Every request follows **controller → accessor → `TowerDbContext`**:

- **Controllers** (`[ApiController]`, `[Route("api/[controller]")]`) handle only HTTP. They never touch the DbContext. `SitemapController` (`/sitemap.xml`) is the one route outside `/api`.
- **Accessors** own the queries. They project straight into response models with `Select` rather than loading entities and mapping them. Projections used in more than one place live in `Utilities/Expressions.cs` or as `IQueryable` extensions in `Utilities/Extensions/`. Accessors are registered with `AddScoped` in `Program.cs`.
- **Models** are split by purpose. `Entities` map 1:1 to tables and views, `Responses` are what leaves the API, `Requests` are what comes in. An entity is never returned.
- Everything is async and takes a `CancellationToken`; read-only queries use `AsNoTracking()`.

### Game data and the cache

Eternals, items and abilities are served from `GameDataCache`, an in-memory copy of everything, rather than queried per request. There is no background job:

1. The cache goes cold 4 hours after its last check of [api.arkheron.net](https://api.arkheron.net/items/index.json).
2. The next request that needs game data rechecks `items/index.json`. Concurrent requests share one check.
3. If the build's `version` isn't in `Patches` yet, `ArkheronImporter` imports it as a new patch and the cache reloads.

Direct database edits therefore only show up after the app restarts. The client loads the game data once through `/api/system/gamedata` and filters it in memory.

Guides, builds and news articles share `ContentCache`, a set of small LRU caches (`LruCache`) whose size and lifetime are configurable (see [Configuration](#configuration)).

### More than one replica

Every replica keeps its own caches in memory, so nothing needs sticky sessions. What keeps them in step:

- **Redis carries signals, not data.** With `ConnectionStrings:Redis` set, a replica that saves, deletes or imports something tells the others through `CacheSignals` (Redis pub/sub), and they drop the same entry or reload the game data. A replica that reconnects drops what it cached, as it may have missed a signal. While Redis is down the site works and entries expire on their own lifetimes.
- **Imports take a Postgres lock** (`ImportLock`), so replicas that find a new Arkheron build or Steam announcement together import it once. The one that imported posts the changes to Discord.
- **Each replica checks Arkheron and Steam on its own clock.** At its check a replica reloads the game data if the database has a later patch than it holds, so it catches up even without Redis.
- **The Trending and Top first pages agree across replicas without sharing anything.** They expire on the clock, in 30-minute slots counted from midnight UTC, and are ranked as of the slot's start, so replicas that fill one at different times show the same list. They can still differ for up to a slot if the data changed between two fills.
- **`RedisMonitor` keeps it healthy and visible.** Every 15 seconds on each replica it starts the listening once Redis is up (however late, so Redis being down at boot only delays it), sends a heartbeat that it should hear back itself, and subscribes again if its own stops coming back (a subscription can go quiet without a disconnect). It posts to the Discord webhook when Redis has been unreachable for 2 minutes and when it's back, or when a replica had to resubscribe. `/api/health` reports `Degraded` (still HTTP 200, so Railway doesn't restart anything) while Redis is configured but not working.
- **Rate limits are counted per replica**, so a caller can get the replica count times each limit. Lower the `RateLimit__*` settings as replicas are added.

Without `ConnectionStrings:Redis`, as in development and with a single replica, nothing is sent.

### Versioned game data

Game data is stored as history, not as a single current state:

- Each entity has an identity table (`Eternals`, `Items`, `Abilities`) and a `...Versions` table.
- A version row is written **only for a patch that changed something**. The state as of a patch is each entity's latest version on or before it. The `Latest...Versions` views hold that rule, so query through them rather than ordering in C#.
- An `AbilityVersions` row is a full snapshot; its levels, stats and mechanics hang off it.
- Fix data-entry mistakes in place. Only real game changes get a new version.

`GameDataCache` loads every version once through `HistoryAccessor` and builds a `GameTimeline`, which reads an item as of any patch and diffs it against its latest.

**Changelogs are derived, never stored.** Each version becomes an `IVersionSnapshot` of `Fact`s, `FactDiff` compares consecutive versions, and `ChangelogBuilder` groups the differences by patch. To give something a changelog, write a snapshot for it. Snapshots leave out what players don't see, such as icon paths, and the first patch on record counts as nothing new.

**Builds lock in the game as of their patch.** Every save sets a build's `PatchId` to the current patch. Its items, abilities and set bonuses are read as of that patch, and comparing against the latest shows what changed since. A build has no history of its own.

### Importers

- **Arkheron:** each new build becomes a patch named after its version, with a version written only for what changed. Damage comes from the API's damage values; what the API lacks carries over from the previous version (damage it lists no values for, an eternal's description, its title when the build has none, whether it's in the game). An item's level 3 upgrade effect comes from the API, worded as the API words it. New eternals and items start out of the game, and the log lists them so they can be filled in. Glossary definitions are never changed. Its mapping must reproduce `V2__Seed.sql`; two importer tests guard this.
- **Steam news:** `SteamNewsCheck` checks Steam once 30 minutes have passed, on demand. `SteamNewsImporter` reads back from the newest announcement until it reaches one it already has, converts BBCode to Markdown (`SteamMarkupExtensions`) and saves each as an article by the Arkheron Official account. If Steam is unreachable, the news page shows what's already imported.

### Authentication and permissions

- Sign-in is Discord OAuth, asking only for `identify`. `DiscordSignIn` saves the user through `UserAccessor` and puts only their `Id` in the `towerhub.auth` cookie. **Role and ban status are read from the `Users` table on each request, never from claims.**
- A username is null until the user chooses one (3–20 ASCII letters, numbers, underscores or hyphens; unique case-insensitively; set once, never changed). Anything shown or published under a user's name must refuse a user with none.
- **Guides:** creators and admins write them. An author edits and deletes their own; an admin can edit or delete anyone's.
- **Builds:** any user with a username can publish. The same own/admin edit rules apply.
- Banned users can't write either.
- **Bans:** an admin bans from the user's page (`POST /api/users/{id}/ban`), optionally deleting their comments and ratings and/or their guides and builds, all in one transaction. Admins and TowerHub's own accounts can't be banned. There's no unban yet; clear `Users.IsBanned` by hand.
- TowerHub Official and Arkheron Official are accounts created by `V1__Initial.sql`, with made-up Discord IDs (1 and 2), so no one can sign in to them.

### Client structure

- `routes.js` is the route table. Every page is loaded through its route's `lazy`, which makes each page its own chunk.
- `AppProvider` wires up the theme, toasts and the current user. `Layout` renders the header, footer and a `Container` that sets the max width and gutters, so pages add no horizontal padding.
- `utilities/api.js` is the only way to call the server, grouped by resource (`api.guides.create`).
- `useCurrentUser` gives the signed-in user. `CurrentUserProvider` loads `/api/users/me` once.

## Design patterns

### Database

- The SQL in `Database/Migrations/` **owns the schema**; EF Core only maps onto it. Never use `dotnet ef migrations`, `EnsureCreated` or `Migrate`.
- A shipped migration is never edited. Add the next file (`V4__AddNewsSlug.sql`: `V`, the version, two underscores, a description) and update the entity and its `DbSet` in `TowerDbContext`.
- The previous version of the API keeps serving while a deploy migrates, so write each migration to work with both the old and new code. Drop or rename a column in a later migration, after the code that stopped using it has shipped.
- Names are PascalCase with no underscores: plural tables (`Items`), columns, singular enum types (`ItemSlot`), and declared constraints and indexes (`"ItemsEternalIdIndex"`). Always double-quote them: `select "Name" from "Items"`.
- Keys are `"Id" integer generated always as identity primary key`. `Eternals.Id` is the game's E number (E04 → 4), set explicitly. Timestamps are `timestamptz`.
- Normalize: no either/or nullable foreign keys, prefer a column only some rows use over a subtype table, store optional per-level numbers as `AbilityStats` rows with a `Unit`, and don't store what can be derived.
- Change a view with `create or replace view` in a new migration. Views read only tables, never other views, and each gets a read-only entity mapped with `ToView`.
- `V2__Seed.sql` loads patch 0.23.0 plus the history of each eternal and item back to 0.16.0, taken from the [patch notes](https://arkheron.com/en_US/news) (the Arkheron API has no old builds). Schema changes must keep it working.
- Flyway applies each file in its own transaction. Don't run migrations against a real database from your machine.

### Server

- Never use `var`. No expression-bodied methods. A method never returns a tuple (declare a record). Always use braces, with the body on its own line.
- A type declares fields, properties and nested types first, then constructors and methods.
- Adding an enum takes three steps: `CREATE TYPE` in a migration, a C# enum in `Server/Enums` whose member names match the values exactly, and a `.MapEnum<...>("Name", nameTranslator: keepNames)` call in `Program.cs`. A value added with `ALTER TYPE ... ADD VALUE` can't be used in the same transaction.
- Enums are written to JSON by name.
- Comments explain a reason, constraint or gotcha, never what the code does.

### Client

- **Components:** function components, one per file, with named exports. A component has a single `return`, and chooses what to render with chained ternaries, not early returns or `if`/`else`. A prop holding a component is PascalCase (`Icon={StarIcon}`).
- **Styling:** each component builds its styles from the theme in a `getStyles(theme)` function below it, one key per element, applied with `sx`:

  ```jsx
  export function ItemCard({ item }) {
    const theme = useTheme();
    const styles = getStyles(theme);

    return (
      <Card sx={styles.root}>
        <Typography variant="h3" sx={styles.title}>{item.name}</Typography>
      </Card>
    );
  }

  function getStyles(theme) {
    return {
      root: { p: 2, bgcolor: theme.palette.background.paper },
      title: { color: theme.palette.primary.main },
    };
  }
  ```

  No CSS files, `style` prop, styled-components or MUI system props. **Never hardcode colors, fonts, pixel spacing, radii or shadows.** A new design value goes into `theme.js` first. Import `useTheme` from `src/utilities/hooks/useTheme` (ESLint blocks MUI's).
- **Theme:** dark mode only, defined in `Client/src/utilities/theme.js`. Headings use Rajdhani and body text uses Inter, both bundled. Spacing is in MUI units (1 = 8px). `theme.tokens` holds layout, shadows, gradients, radii, motion keyframes, colors and fonts.
- **Mobile first:** base styles are the 375px phone layout, widened with responsive values (`flexDirection: { xs: 'column', md: 'row' }`) or `theme.breakpoints.up`. Default MUI breakpoints only. Touch targets are at least 44×44px, nothing is hover-only, and nothing scrolls horizontally at 320px. Use `dvh`, not `vh`, and pad edge-pinned elements with `env(safe-area-inset-*)`.
- **Loading:** MUI `Skeleton` shaped like the content, never spinners. The container gets `role="progressbar"` and an `aria-label` such as "Loading eternals".
- **Errors:** toasts through `showToast(message, severity)` from `useToast`, never inline alerts. A failed `api` request already toasts, so don't toast it again. A status the caller handles itself (a 404, say) goes in that request's `expected` list and shows no toast.
- **Data fetching:** read with `useApi(load, key)`, which returns `{ data, error, isLoading, setData }`. Call writes from event handlers. Catch a failed write only to reset state.
- **Filtered lists:** for in-memory filtering, give `FilterGrid` its `items` and `useFilters(config)`, each filter with a `match`. For server-filtered, paged lists use `useFilters(config, { pageSize, load })`, where `load(query, signal)` resolves to `{ items, total }`. Every filter lives in the address under its key, left out at its initial value, so a link like `/builds?author=Ravah` opens the list filtered; the sort is `?sort=` through `useSortParam`.
- **Markdown:** user-written Markdown renders through `MarkdownBody` (`components/markdown/`). Never add `rehype-raw`, and send every link and image through `resolveLink`. `MarkdownReference`, the editor's cheat sheet, must list what `MarkdownBody` renders, so change both together.
- **SEO:** every page renders `<PageMeta>` with a `title` and `description`. A fixed-address page is listed in `SitemapController`. A data-driven page passes `noIndex` until it's designed. Private pages (`/profile`) always pass `noIndex` and stay out of the sitemap. `public/robots.txt` must never disallow `/api`.
- **Imports:** routing comes from `react-router`, not `react-router-dom`.
- **Game art:** lives in `assets/eternals/{slug}/` and `assets/items/{slug}/` and is looked up by slug with `import.meta.glob`.

## Coding standards

A few rules are mechanical, and the tooling enforces them: ESLint (with formatting) for the client, and `dotnet format` plus warnings-as-errors for the server. The rest are in [CLAUDE.md](CLAUDE.md). The ones people trip over most:

- JavaScript statements end with a semicolon, and `else` goes on a new line after the closing brace.
- Always use braces for `if`, `else`, `for` and `while`, in C# too.
- JavaScript only on the client, never TypeScript.
- Pin dependencies through `package-lock.json` and exact NuGet `Version` attributes, and prefer releases at least two weeks old.

## Testing

### Client

Vitest and Testing Library, in `*.test.jsx` files next to the code. Query by role or text. Import `describe`, `it` and `expect` from `vitest`, because globals are off.

### Server

NUnit, in `Tests/`. The API tests run against a real Postgres:

- `TestDatabase` (a `[SetUpFixture]`) starts one Postgres container per run and applies every migration in order, the seed included, then keeps the game data they leave (`pg_dump`) and empties those tables. Tests that need game data replay it with `TestDatabase.SeedAsync`.
- `TowerApiFactory` runs the API in memory with a `FakeArkheron` (offline unless turned on; online it serves the saved 0.23.0 build in `Tests/Fixtures/Arkheron`, or the next build in its `1.0.0` folder), a `FakeSteam` (offline unless turned on), a `FakeDiscord` that answers sign-ins, and a movable `TestClock`.
- `ReplicaTests` starts a Redis container and two `TowerApiFactory` instances that share it and the database, as two replicas do. `RedisOutageTests` starts an app while Redis is down, then starts Redis. A test that checks when a list page expires calls `TestClock.AlignTo` first, as pages expire on slot boundaries.
- A test that commits data calls `ResetAsync`, which empties the tables (except TowerHub's own accounts) and the caches. Tests that delete users keep the official accounts (`user.DiscordId > 2`).

When you change behavior, add or update a test. When you change the importer, keep `Import_WritesNoVersions_WhenTheBuildChangedNothing` and `Import_LosesNothing_WhenTheBuildChangesEverything` passing.

## Working on common tasks

**Add an API endpoint.** Put the query in an accessor (projecting into a response model), call it from a controller action that handles only HTTP, register any new accessor in `Program.cs`, and add a method to the matching group in `Client/src/utilities/api.js`. Add a test in `Tests/`.

**Add a page.** Create `XxxPage.jsx` under `Client/src/pages/<area>/`, render `<PageMeta>`, register it in `routes.js` with `lazy`, and add its path to `SitemapController` (or pass `noIndex`; see above). Give it a loading skeleton and a test.

**Change the schema.** Add the next numbered migration, update the entity and `DbSet`, then check the seed and importer still work. Reset your local database with `./Database/Reset.ps1` to try it from scratch.

**Add a Postgres enum.** See the three steps under [Server](#server).

**Give something a changelog.** Write an `IVersionSnapshot` for it; see [Versioned game data](#versioned-game-data).

**Add a setting.** Put a key in `Server/appsettings.json` (empty if it's a secret), set it locally with `dotnet user-secrets`, and add it to the table below. Mention it in your PR so a Railway variable gets set before deploy.

## Configuration

The API reads its settings through .NET's configuration system, not a `.env` file. Each source overrides the ones before it:

1. `Server/appsettings.json`: shared defaults.
2. `Server/appsettings.Development.json`: local development only. It holds the local Docker credentials and never real secrets.
3. User secrets (`dotnet user-secrets set "Key" "value" --project Server`): real secrets on your own machine, stored outside the repo.
4. Environment variables: production values, set in Railway. A JSON key like `ConnectionStrings:Tower` becomes `ConnectionStrings__Tower`.

| Variable                       | Needed  | Notes                                                                                   |
| ------------------------------ | ------- | --------------------------------------------------------------------------------------- |
| `ConnectionStrings__Tower`     | Always  | Postgres connection string                                                              |
| `ConnectionStrings__Redis`     | Replicas | Secret. A StackExchange.Redis connection string (`host:6379,password=...`). Needed only with more than one replica; without it nothing is sent |
| `PORT`                         | Railway | Set to `8080`, the port the container listens on                                        |
| `ASPNETCORE_ENVIRONMENT`       | No      | Defaults to `Production` in the container                                               |
| `Arkheron__BaseUrl`            | No      | Defaults to `https://api.arkheron.net/`                                                 |
| `AllowedHosts`                 | No      | Defaults to `towerhub.io;healthcheck.railway.app` (`localhost` in Development). Set it only to allow another host |
| `RateLimit__Writes__Burst`     | No      | Writes a user (or address, when signed out) can make at once. Defaults to `10`          |
| `RateLimit__Writes__RefillSeconds` | No  | Seconds to earn back one write. Defaults to `3`                                         |
| `RateLimit__Reads__PerMinute`  | No      | API reads an address can make in a minute. Defaults to `300`                            |
| `RateLimit__Reads__SearchesPerMinute` | No | Of those, how many can be searches (`?search=` and `/api/system/search`). Defaults to `120` |
| `Cache__Builds__Capacity`      | No      | Recently read builds held in memory. Defaults to `300`                                  |
| `Cache__Guides__Capacity`      | No      | Recently read guides held in memory. Defaults to `100`                                  |
| `Cache__News__Capacity`        | No      | Recently read news articles held in memory. Defaults to `30`                            |
| `Cache__BuildPages__Capacity`  | No      | First pages of the Trending and Top build lists held in memory. Defaults to `60`        |
| `Cache__GuidePages__Capacity`  | No      | First pages of the Trending and Top guide lists held in memory. Defaults to `40`        |
| `Cache__Builds__LifetimeHours` | No      | Hours a cached build lives. Defaults to `1`                                             |
| `Cache__Guides__LifetimeHours` | No      | Hours a cached guide lives. Defaults to `1`                                             |
| `Cache__News__LifetimeHours`   | No      | Hours a cached news article lives. Defaults to `4`                                      |
| `Cache__BuildPages__LifetimeHours` | No  | Length of a build list page's slot, which it expires at the end of. Defaults to `0.5`   |
| `Cache__GuidePages__LifetimeHours` | No  | Length of a guide list page's slot, which it expires at the end of. Defaults to `0.5`   |
| `RateLimit__Reads__BotKey`     | No      | Secret. The Discord bot sends it as `X-Bot-Key` and its reads aren't counted against the limits above. Without it nobody is exempt |
| `Discord__CacheWebhook`        | No      | Secret. A Discord webhook URL; when a new Arkheron build is imported, its changes are posted there, along with every ban and report. Without it nothing is posted |
| `Discord__ClientId`            | Railway | The Discord application's client ID. Required with the secret: the API fails every request without them |
| `Discord__ClientSecret`        | Railway | Secret. The Discord application's client secret. The application must list `https://towerhub.io/api/auth/discord/callback` under OAuth2 → Redirects |

**Client variables:** Vite compiles any `VITE_*` variable into public JavaScript, so never put a secret in one. The client needs none today, because it calls the API at relative `/api` paths.

Never commit secrets, or put them in a `Dockerfile` or a `VITE_*` variable.

## Deployment

The `Dockerfile` builds a single container: it builds the client, publishes the API, and copies the client into `wwwroot`. Postgres is not in the image; it runs as its own Railway service, and schema changes ship as migrations that a separate Flyway service applies.

To run the container locally against the compose database:

```sh
docker build -t tower .
docker run --rm -p 8080:8080 -e ConnectionStrings__Tower="Host=host.docker.internal;Port=5432;Database=tower;Username=tower;Password=tower_dev" tower
```

Then open http://localhost:8080.

If `Server` ever references another project, add its `.csproj` to the Dockerfile's restore step.

### Railway

Railway ends HTTPS at its proxy, so the app trusts `X-Forwarded-Proto` and `X-Forwarded-Host`. Discord's return address and the cookie's `Secure` flag depend on that. Railway settings live in the dashboard, not in a `railway.json`.

**App service**

1. Add a service from this GitHub repo. Railway detects the `Dockerfile`.
2. Under **Variables**, add the following (replace `Postgres` if your database service is named differently):

   ```
   ConnectionStrings__Tower=Host=${{Postgres.RAILWAY_PRIVATE_DOMAIN}};Port=5432;Database=${{Postgres.PGDATABASE}};Username=${{Postgres.PGUSER}};Password=${{Postgres.PGPASSWORD}}
   PORT=8080
   ```

   Don't use `DATABASE_URL`: Npgsql doesn't accept the `postgresql://` format.
3. Under **Settings**:
   - **Healthcheck path:** `/api/health`
   - **Watch Paths:** `/Client/**`, `/Server/**`, `/Dockerfile` and `/global.json`, so a migration-only commit doesn't rebuild the app
   - **Wait for CI:** on
4. Under **Networking**, add the custom domain `towerhub.io` with port `8080`. A generated `*.up.railway.app` domain gets a 400 unless you add it to `AllowedHosts`.

**Postgres service.** Add a PostgreSQL service with no public networking (no TCP proxy). The app reaches it over Railway's private network.

**Replicas (optional).** One replica needs none of this. For more:

1. Add a Redis service with no public networking.
2. On the app service add `ConnectionStrings__Redis=${{Redis.REDISHOST}}:${{Redis.REDISPORT}},password=${{Redis.REDISPASSWORD}}` (replace `Redis` if the service is named differently).
3. Add `;Maximum Pool Size=40` to `ConnectionStrings__Tower`. Npgsql opens up to 100 connections per replica by default and Postgres accepts 100 in all, so the replicas' pools together must stay under that.
4. Set the replica count in the app service's settings.

**Migrations service**

1. Add a service from the same repo and set **Settings → Source → Root Directory** to `/Database`, so Railway builds `Database/Dockerfile`.
2. Under **Variables**:

   ```
   FLYWAY_URL=jdbc:postgresql://${{Postgres.RAILWAY_PRIVATE_DOMAIN}}:5432/${{Postgres.PGDATABASE}}
   FLYWAY_USER=${{Postgres.PGUSER}}
   FLYWAY_PASSWORD=${{Postgres.PGPASSWORD}}
   ```

3. Set **Watch Paths** to `/Database/**` and the restart policy to **On Failure** with 5 retries. Give it no domain and no healthcheck.

It rebuilds when `Database/` changes, runs `flyway migrate` and exits. After a deploy that adds a migration, check its logs for `Successfully applied`. Railway doesn't order services, so the app can start before the migration finishes, which is why every migration must work with the previous code too.

### Domain

`Client/public/robots.txt`, `PageMeta` and `SitemapController` each write the domain out. A domain change updates all three.

## Continuous integration

`.github/workflows/ci.yml` runs on every pull request and every push to `main`:

- **Client:** `npm ci`, lint (including formatting), tests, build
- **Server:** restore, format check, build with warnings as errors, tests (the runner's Docker hosts the test database)

## Pull requests

- Branch off `main`, which is the default branch.
- Keep a change focused, and run the [pre-push checks](#before-you-push) first.
- Describe what changed and why. Call out any new migration, new setting or change to the importer.
- Don't edit a shipped migration, and don't commit secrets.
