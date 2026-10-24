# CLAUDE.md

## Project

Tower is the Arkheron database and community hub. It's a monorepo with three parts:

- **Client/**: React 19 + Vite + MUI 9 + React Router 8. JavaScript only, never TypeScript.
- **Server/**: ASP.NET Core Web API on .NET 10 with controllers and EF Core (Npgsql).
- **Database/**: Versioned SQL migrations that define the schema and load the seed, applied by Flyway. Postgres 18.

The prototype at https://bogrodnik.github.io/Tower/ is a **visual reference only**, for colors, layout and feel. Don't copy its code or structure, and don't build its features unless asked.

Current state: the header, a footer linking to the database, content and about pages, blank placeholder pages for the home page and every other route (news articles, profile, users and draft), a news page (searchable and filterable by category, loaded a page at a time from `GET /api/news`) fed by an automatic import of Arkheron's Steam announcements, a blank privacy policy page, a not-found page, an eternals page, an items catalog (searchable, filterable by slot, eternal and mechanics) and a page for each item (icon, slot, name and lore, its abilities, then a changelog from `GET /api/items/{slug}/changelog`), a spotlight page for each eternal (key art with its name, title, lore and set bonus, then a loadout of item and ability icons, where the chosen one shows its card beside its demonstration video or a placeholder, then a changelog of what each patch changed about the eternal, its ability and its items), `GET /api/health`, `GET /api/system/gamedata` (the eternals and the items in the game as of the latest patch, each item naming its eternal) and `GET /api/eternals/{slug}/changelog`, Steam sign-in (`/api/auth/steam/login`, `POST /api/auth/logout`, `GET /api/users/me`, `PUT /api/users/me/username`, a `Users` table, an account menu in the header and a dialog that makes a new user choose a username), guides (a `/guides` list, a page for each guide with its Markdown body, and an editor where creators write a guide at `/guides/new` (linked from the guides page and the profile) and edit or delete one in place on its own page (`?edit` opens the editor), backed by `/api/guides` and a `Guides` table), builds (a `/builds` list, searchable and filterable by tag and eternal and loaded a page at a time from `GET /api/builds`, each card showing its six items, tags and Outdated and Obsolete chips, a page for each build with its name, author, tags, a share button, Outdated and Obsolete chips whose tooltips say what has changed since its patch and which items have left the game, a loadout of gear and consumables shown as they were in its patch, and a plain-text summary, plus an editor where any user with a username publishes a build at `/builds/new` (linked from the profile) and edits or deletes one in place (`?edit`), backed by `/api/builds` and the `Builds` and `BuildTags` tables), `/robots.txt` and a `/sitemap.xml` built from the game data, the guides and the builds, the core data model (eternals, items and abilities, versioned by patch) with a seed migration for the initial data, an in-memory cache of the game data, and an automatic import of each new build from the Arkheron API.

## Commands

```sh
docker compose up -d                  # local Postgres on :5432
dotnet run --project Server           # API on http://localhost:5080
cd Client && npm run dev              # client on http://localhost:5173, proxies /api to :5080
```

Before calling a change done, run what CI runs:

```sh
# Client/ (npm run lint:fix fixes most lint errors automatically)
npm run lint && npm test && npm run build
# repo root (Docker must be running for the tests)
dotnet format Tower.slnx --verify-no-changes && dotnet build Tower.slnx --warnaserror && dotnet test Tower.slnx
```

Don't verify changes by hand. That means no screenshots, no starting the app or dev servers, and no calling endpoints to check them. The user does that verification.

## Coding standards

These apply everywhere. ESLint enforces the JavaScript formatting rules.

- Keep comments short. Only explain what the code can't say itself, such as a reason, a constraint or a gotcha. Never restate what the code does.
- Always use braces for `if`, `else`, `for` and `while`, even around one statement, and never put the body on the same line as the condition. This applies to C# too.
- Folder names are camelCase in `Client/` (`components/skeletons`, `utilities/hooks`) and PascalCase everywhere else (`Server/Utilities/Cache`, `Database/Migrations`, `Tests/Fixtures`). Game art folders are the exception: they're named by slug.
- In C#, every method has a block body with braces. Never use an expression-bodied method (`=>`). Lambdas are fine.
- In C#, never use `var`, anywhere, including `Tests/`, `foreach` loops, `using` declarations and lambdas. Write the type out (`List<EternalVersion> versions = ...`). Target-typed `new()` is fine. `.editorconfig` makes `dotnet format` flag `var` in `Server/`.
- In C#, a method never returns a tuple. Declare a record for the result instead.
- In C#, a type declares its fields, properties, nested records and nested classes first, then its constructors and methods.
- In JavaScript, end every statement with a semicolon.
- In JavaScript, put `else` and `else if` on a new line after the closing brace, never `} else {`:

```js
if (isLoading) {
  return null;
}
else if (error) {
  return <ErrorMessage />;
}
else {
  return <Items />;
}
```

## Client

- A prop that holds a component or JSX element is PascalCase (`Icon={StarIcon}`, `component={RouterLink}` is MUI's and exempt).
- Use function components, one component per file. The exceptions are a skeleton, which can be a local component in the module it stands in for, and a part only that component uses (`CardHeader` in `Card.jsx`). Component files are PascalCase (`Header.jsx`); hooks and helpers are camelCase (`useTheme.js`), with hooks in `utilities/hooks/`.
- Use named exports (`export function Header`, imported as `import { Header } from './Header'`). Use a default export only where something requires one, such as a config file (`vite.config.js`).
- `components/` holds reusable UI, and `components/skeletons/` holds reusable skeletons for things like cards and lists (`CardSkeleton`). `pages/` holds route components named `XxxPage.jsx`, registered in `routes.js` as children of the `Layout` route. Each loads through the route's `lazy`, so every page is its own chunk; don't use `React.lazy` or a `Suspense` boundary for pages. `utilities/` holds hooks and helpers. `assets/` holds files imported from code. Game art has a folder per eternal or item, named by its slug (`assets/eternals/ravah/keyart.webp`, `assets/items/wrath-cleaver/icon.webp`), and components look it up by slug with `import.meta.glob`.
- A component has a single `return`. To choose what it renders, chain ternaries inside it (`isLoading ? <Skeleton /> : items ? <Items /> : null`) rather than returning early or using `if`/`else`.
- Show loading with skeletons (MUI `Skeleton`) shaped like the content they stand in for, not spinners. Give the skeleton's container `role="progressbar"` and an `aria-label` such as "Loading eternals".
- Report errors with toasts, not inline `Alert`s. Call `showToast(message, severity)` from `useToast`. A failed `api` request already shows its own toast, so never toast it again. All toasts go through `ToastProvider`, which shows them in the bottom right; don't render a `Snackbar` anywhere else.
- Import routing from `react-router`, not `react-router-dom`.
- Style components with the style-object pattern below. Don't use CSS files, the `style` prop or styled-components. MUI 9 removed system props, so `<Box p={2}>` no longer works.
- Call the API with relative `/api/...` URLs. Every request goes through `api` in `utilities/api.js`, grouped by resource (`api.guides.create`). Read with `useApi(load, key)` from `utilities/hooks/useApi`, such as `useApi((signal) => api.eternals.get(slug, signal), slug)`. It loads again when `key` changes and returns `{ data, error, isLoading, setData }`. Call writes from an event handler. When a request fails, `api` shows the API's reason in a toast through `ToastProvider` and then throws it as the error's message, with the response's `status` on the error. A status the caller handles itself, such as the 404 for a missing guide, goes in that request's `expected` list and shows no toast. Catch a failed write only to reset state, such as `isSaving`.
- A list filtered in memory passes `FilterGrid` its `items` and the filters from `useFilters(config)`, and each filter has a `match`. A list the server filters and pages, such as the news, passes `useFilters(config, { pageSize, load })` instead, where `load(query, signal)` resolves to `{ items, total }`. `FilterGrid` then shows the pages it loads: the card variant's Load more adds the next page, and the list variant's page controls swap pages.
- Render Markdown that users write, such as a guide's body, with `MarkdownBody` from `components/markdown/`. It never builds an HTML string, so HTML in the Markdown shows as text: never add `rehype-raw`. Every link and image passes through `resolveLink`. An image loads from a path on this site or any web address, with `referrerPolicy="no-referrer"`, and anything else shows its caption. `MarkdownReference`, the editor's cheat sheet, lists what `MarkdownBody` renders, so a change to one needs the same change to the other.
- Every page renders `<PageMeta>` with its `title` and `description`, which React puts in the document head. A page with a fixed address, such as `/items`, is listed in `SitemapController`. A page whose addresses come from data, such as `/items/{slug}`, passes `noIndex` until it's designed. Then drop `noIndex` and add the query that lists its paths to `SitemapController`. Private pages, such as `/profile`, always pass `noIndex` and stay out of the sitemap.
- `public/robots.txt` is a static file. It must never disallow `/api`, because crawlers fetch from it to render pages. It disallows the profile pages, `/profile` and `/users/`, which also always pass `noIndex`.
- Read the signed-in user with `useCurrentUser`. It reads from `CurrentUserProvider`, which wraps the app, loads `/api/users/me` once and treats a 401 as signed out rather than an error. `user.username` is null until the user chooses one in `UsernameForm` on the profile page. The form's username pattern must match `SetUsernameRequest.Pattern` on the server. Sign-in is a plain link to `/api/auth/steam/login?returnUrl=...`, never a fetch, because the browser has to go to Steam.
- Tests use Vitest + Testing Library, in `*.test.jsx` files next to the code. Query by role or text. Import `describe`/`it`/`expect` from `vitest`, because globals are off.

### Component styling

Keep JSX markup free of style values. Each component builds its styles from the theme in a `getStyles(theme)` function below the component, with one key per element or section (`root`, `header`, `card`), and applies them with `sx`:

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
    root: {
      p: 2,
      bgcolor: theme.palette.background.paper,
      border: `1px solid ${theme.palette.divider}`,
    },
    title: {
      color: theme.palette.primary.main,
    },
  };
}
```

- Apply style objects with `sx`, not `style`. Only `sx` supports responsive breakpoint values, hover and other states, and theme spacing units.
- Props that choose a variant or behavior (`variant`, `component`, `position`, `underline`) stay in the markup. Anything that's CSS goes in the style object.

### Theme: `src/utilities/theme.js`

Dark mode only. **Never hardcode colors, fonts, px spacing, radii or shadows in a component.**

- Take colors from `theme.palette`: `primary.main`, `secondary.main`, `warning.main`, `error.main`, `text.primary`, `text.secondary`, `text.muted`, `background.default`, `background.paper` and `divider`.
- Spacing is in MUI units, where 1 = 8px, so `p: 2` is 16px. `borderRadius: 1` is 6px; use `tokens.radius.sm` or `.lg` for 3px or 10px.
- For typography, use the `variant` prop: `h1`–`h6` are Rajdhani, `body1`/`body2`/`caption` are Inter, and `brand` is the TOWER wordmark.
- `theme.tokens` holds values MUI has no slot for: `layout` (maxWidth, gutter, pageY, sectionGap, headerHeight), `shadows` (glows), `gradients`, `radius`, `motion` (easings, durations, stagger and keyframes), and the raw `colors` and `fonts`.
- Animate with the keyframes in `tokens.motion`, applied through `animation` in a style object. For something arriving, spread `entrance(theme, order)` from `utilities/motion.js`; `order` staggers siblings. The keyframes move with `translate` and `scale`, not `transform`, so they don't fight an element's own transform. Reduced motion is handled once in the theme's `CssBaseline`, so components don't check `prefers-reduced-motion`.
- Read the theme with `useTheme` from `src/utilities/hooks/useTheme`. ESLint blocks MUI's own `useTheme`.
- A new design value goes into `theme.js` first. A style that repeats across the app belongs in a `components` override in the theme, not copied between style objects.
- `<Container>` already applies the 1400px max width and the side gutters. `Layout` wraps every page in one, so pages must not add their own horizontal padding.
- `text.muted` has a 4.4:1 contrast ratio, just under WCAG AA for small text. Use it only for de-emphasized text. Anything users need to read gets `text.secondary` or brighter.

### Mobile first

- Build for a 375px phone first. Base styles are the phone layout; add wider layouts with responsive values in style objects, such as `flexDirection: { xs: 'column', md: 'row' }` or `[theme.breakpoints.up('md')]: { ... }`. Avoid `breakpoints.down`.
- Use MUI's default breakpoints only: sm 600, md 900, lg 1200, xl 1536.
- Make touch targets at least 44×44px. Nothing may depend on hover alone.
- Nothing may scroll horizontally at 320px. Wide content such as tables scrolls inside its own container.
- Use `dvh`, not `vh`, for full-height layouts.
- Prefer responsive style values over `useMediaQuery`. Use JS breakpoint checks only for behavior CSS can't express.
- `viewport-fit=cover` is on, so anything pinned to a screen edge must pad with `env(safe-area-inset-*)`.

## Server

- Namespaces follow the folder path (`Server/Utilities/Cache` → `Tower.Server.Utilities.Cache`).
- Requests flow controller → accessor → `TowerDbContext`. Controllers only deal with HTTP: routing, validation and status codes. They never use the DbContext directly. Accessors own the queries and are registered in `Program.cs` with `AddScoped`.
- Accessors project straight into response models with `Select` rather than loading entities with `Include` and mapping them afterwards. A projection used in more than one query is a static `Expression<Func<...>>` in `Utilities/Expressions.cs`. A whole query projection can be an `IQueryable` extension in `Utilities/Extensions/`, such as `EternalExtensions.SelectDetails`. Extensions never take the DbContext; they reach related rows through navigations, such as `Item.Latest` and `Ability.Latest`.
- Controllers use `[ApiController]` and `[Route("api/[controller]")]`, and every route lives under `/api`. The one exception is `SitemapController`, which serves `/sitemap.xml` at the root because crawlers look for it there.
- `Models/Entities/` holds entity classes that map 1:1 to tables and views (`Tower.Server.Models.Entities`), `Models/Responses/` the response models, and `Models/Arkheron/` the Arkheron API's payloads. Never return entities from a controller; map them to response models first.
- News is imported the same way, with no background job. `NewsAccessor` waits on `NewsCache`, which checks Steam's news API once 30 minutes have passed since its last check. `SteamNewsImporter` reads back from the newest announcement until it reaches one it already has, converts each one's BBCode to Markdown with `SteamMarkupExtensions`, and saves it as an article by Arkheron Official, with the cover art from Steam's events page when it has one. News articles have a page at `/news/{slug}` and are in the sitemap.
- Controllers read game data from `GameDataCache`, which holds all of it in memory. There's no background job: the cache goes cold 4 hours after it last checked api.arkheron.net, and the next request checks `items/index.json` again, with concurrent requests waiting on the same check. When its `version` isn't a patch yet, `ArkheronImporter` imports the build and the data is reloaded. Otherwise only the time of the check changes. Edits made straight to the database only show after a restart.
- Sign-in is Steam OpenID plus an auth cookie, `towerhub.auth`. `SteamSignIn` saves the user through `UserAccessor`, then leaves only the user's `Id` in the cookie, as `ClaimTypes.NameIdentifier`. Read a user's role and ban from `Users` on each request, never from claims, so changes apply at once. The keys that encrypt the cookie live only in the container, so each deploy or restart signs everyone out. When a request still comes back 401, `api` tells `CurrentUserProvider`, which shows the user signed out.
- TowerHub Official and Arkheron Official are TowerHub's own accounts, which publish news. `V1__Initial.sql` adds them with the made-up Steam IDs 1 and 2, which no real account has, so no one can sign in to them. Tests that delete users keep them (`user.SteamId > 2`).
- A new user has no username (`Users.Username` is null) until they choose one, and `UserAccessor.SetUsernameAsync` sets it only while it's still null, so it never changes. Usernames are 3 to 20 ASCII letters, numbers, underscores or hyphens, unique regardless of case. Names in `UserAccessor.ReservedUsernames` (admin, towerhub, steam and the like, ignoring case, `_` and `-`) count as taken. Anything that shows or publishes under a user's name must refuse a user with no username yet.
- Creators and admins write guides. An author edits and deletes their own, and an admin anyone's (`CurrentUser.CanWrite` and `CanEdit`). A banned user can't write, and a user with no username can't publish. `GuidesController` reads all of this from the database on every request, so a new role or a ban applies at once.
- Any user with a username publishes builds, and an author edits and deletes their own, and an admin anyone's (`CurrentUser.CanPublishBuilds` and `CanEditBuild`). A banned user can't do any of these. Every save locks the build to the current patch. `BuildsController` checks that each item is in its slot and in the game, meaning its own latest version is active: an eternal leaving rotation doesn't take its items out, and doesn't make a build outdated or obsolete.
- `GameDataCache` loads every version once, through `HistoryAccessor`, and builds both the changelogs and a `GameTimeline` from it. `GameTimeline` reads an item as of any patch and diffs it straight against its latest version, which is how a build gets its locked-in items and what has changed since.
- Changelogs are derived from the versions, never stored. Each version becomes an `IVersionSnapshot` that breaks it into `Fact`s, `FactDiff` compares each version's facts with the one before, and `ChangelogBuilder` groups the changes by patch. To give something else a changelog, write a snapshot for it. A snapshot leaves out what players don't see, such as `IconPath`, so a version that changed only that adds no entry. The first patch on record is where history starts, so nothing in it counts as new.
- Enums live in `Enums/` (`Tower.Server.Enums`), not `Models/`.
- JSON writes enums by name (`"Weapon"`), not as numbers, through the `JsonStringEnumConverter` in `Program.cs`.
- Use async throughout and pass `CancellationToken`. Use `AsNoTracking()` for read-only queries.
- The connection string is `ConnectionStrings:Tower`. Only the local Docker credentials belong in `appsettings.Development.json`.
- Tests use NUnit in `Tests/`. `TestDatabase` (a `[SetUpFixture]`) starts one Postgres container per run and builds the schema by running the migrations in version order, leaving out the seed. `TowerApiFactory` runs the API in memory against it, with `FakeArkheron` in place of the live API (offline unless a test turns it on; online it serves the saved 0.23.0 build in `Tests/Fixtures/Arkheron`), `FakeSteam` in place of Steam's news API (offline unless a test turns it on; online it serves the announcements a test gives it) and a `TestClock` tests can move. Tests that commit call `ResetAsync` to empty the tables, except for TowerHub's own accounts, and the caches.

## Database

- The SQL in `Database/Migrations/` owns the schema. EF Core only maps onto it. Never use `dotnet ef migrations`, `EnsureCreated` or `Migrate`.
- Migrations are Flyway files (`V3__AddNewsSlug.sql`, the next after the seed), applied in version order. Flyway runs each one a database hasn't had yet in its own transaction and records it in `flyway_schema_history`. The API never migrates. Locally, `docker compose up -d` runs Flyway; on Railway, a separate service built from `Database/Dockerfile` runs it on each deploy. Don't hand-roll a runner.
- A migration that has shipped is never edited: to change the schema, add the next numbered file with the `ALTER`, and update the entity class and `DbSet`. Write each so the previous version of the code still works with it, because that version serves until the deploy finishes. Don't run migrations against a real database yourself.
- `V1__Initial.sql` is the whole schema, plus TowerHub's own accounts. A view is changed with `create or replace view` in a new migration. Views read only tables, never other views, and each one gets a read-only entity in `Server/Models/Entities` mapped with `ToView`.
- `V2__Seed.sql` loads the initial game data (patch 0.23.0, the Arkheron API build it came from) as a single DO block. It also has the history of each eternal and item back to 0.16.0, worked back from the patch notes at arkheron.com/en_US/news, so each one's latest version is still the 0.23.0 build. Tests leave it out and load it with `TestDatabase.SeedAsync`, so a schema change must keep it working.
- **Names are PascalCase with no underscores:** plural tables (`Items`), columns (`GameIdentifier`), singular enum types (`ItemSlot`), enum values (`'Consumable'`), and the names of constraints and indexes you declare (`"AbilityVersionsAbilityIdPatchIdKey"`, `"ItemsEternalIdIndex"`). Postgres's generated names for primary keys, foreign keys and single-column `unique` are fine.
- Postgres folds unquoted names to lowercase, so always double-quote them, in scripts and in any raw SQL: `select "Name" from "Items"`. EF Core's default names match, so no naming convention is configured.
- Default primary key: `"Id" integer generated always as identity primary key`. The dataset is small, so use `integer` for keys, not `bigint`. `Eternals` is the exception: its `Id` is the game's E number (E04 → 4), set explicitly. Use `timestamptz` for timestamps.
- Keep tables normalized:
  - No either/or nullable foreign keys. When a row can belong to different kinds of owner, the owners point at it instead (`Eternals.AbilityId`, `ItemAbilities`).
  - Prefer a column that only some rows use over a separate subtype table, such as `ItemVersions.MaxStackCount`, which only matters for consumables.
  - Optional numbers that vary by ability level (cooldown, ammo, reload time) are `AbilityStats` rows with a `Unit`, not nullable columns.
  - Don't store what can be derived.
- A Postgres enum needs three things: `CREATE TYPE` in `Enums/`, a C# enum in `Server/Enums` whose member names match its values exactly, and a registration in `Program.cs`: `.MapEnum<ItemSlot>("ItemSlot", nameTranslator: keepNames)`. Without the null name translator, Npgsql would expect snake_case values.
- A value added with `ALTER TYPE ... ADD VALUE` can't be used in the transaction that adds it.
- Game data is versioned by patch. Each entity has a stable identity table (`Eternals`, `Items`, `Abilities`) and a `...Versions` table. A version row is written only for a patch that changed something, and the state as of a patch is each entity's latest version released on or before it. An `AbilityVersions` row is a full snapshot: its levels, stats and mechanics hang off it. Correct data-entry mistakes in place; only real game changes get a new version.
- Each new Arkheron build becomes a patch named after its version. The importer writes a version only for what changed and carries over what the API doesn't have: `DamageText`, `UpgradeEffect`, an eternal's `Title` and `Description`, and `IsActive`. It never changes glossary definitions, and new eternals and items start out of the game. Its mapping (mechanic names, stats from `cooldownSeconds`, `ammo` and the rest) must reproduce `V2__Seed.sql`; `Import_WritesNoVersions_WhenTheBuildChangedNothing` fails if it doesn't, and `Import_LosesNothing_WhenTheBuildChangesEverything` checks nothing curated is lost.
- A build locks in the game as of its `PatchId`, the patch current when it was last saved, and every save moves it to the current patch. Read its items, their abilities and their eternals' set bonuses as of that patch, never the latest. Comparing them with their latest versions shows what has changed since. A build has no history of its own.
- The "latest version" rule lives in the `Latest...Versions` views (`LatestItemVersions`), which point each entity at its current version. Query through them rather than ordering versions in C#.

## Privacy policy

The privacy policy page (`Client/src/pages/privacy/PrivacyPolicyPage.jsx`) is blank on purpose, and the owner will write it later. Don't check features against it, don't bring it up, and don't add policy updates to plans.

## Configuration and deployment

- The site lives at https://towerhub.io. `Client/public/robots.txt`, `PageMeta` and `SitemapController` each write the domain out, so a domain change means updating all three.
- The app ships as one container (`Dockerfile`). The API serves the built client from `wwwroot` and returns `index.html` for any route that isn't an API route or a file, so client routes work on refresh. Unknown `/api` routes return 404.
- Railway ends HTTPS at its proxy, so the app takes the scheme and host from `X-Forwarded-Proto` and `X-Forwarded-Host`, trusting any sender because only that proxy can reach it. Steam's return address and the cookie's `Secure` flag depend on it.
- Postgres runs as its own Railway service with no public access, reached only over the private network. It is never part of the app image. Schema changes are migrations, applied by the separate Flyway service. Railway doesn't order services, so a migration may finish after the new code starts. Railway settings (healthcheck, watch paths, restart policy) are set in the dashboard, not in a `railway.json`, because Railway deprecated config as code.
- If Server gains a reference to a new project, add that project's `.csproj` to the restore step in the `Dockerfile`. The migrations don't go in the app image: `Database/Dockerfile` builds the Flyway image for the migrate service.
- Configuration comes from appsettings plus environment variables (`Section__Key`). There's no `.env` file. A new setting gets a key in `appsettings.json` (empty if it's a secret), `dotnet user-secrets` for local secrets, and a Railway variable for production. Document it in the README's Configuration table.
- Never commit secrets, and never put them in the `Dockerfile` or in `VITE_*` variables. Vite compiles those into the public JavaScript.

## Git and CI

- The default branch is `main`. `.github/workflows/ci.yml` runs on pushes to `main` and on every pull request.
- npm and NuGet packages are pinned through `package-lock.json` and exact `Version` attributes. When adding packages, prefer releases that are at least two weeks old.
