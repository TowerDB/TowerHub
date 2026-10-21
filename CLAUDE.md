# CLAUDE.md

## Project

Tower is the Arkheron database and community hub. It's a monorepo with three parts:

- **Client/**: React 19 + Vite + MUI 9 + React Router 8. JavaScript only, never TypeScript.
- **Server/**: ASP.NET Core Web API on .NET 10 with controllers and EF Core (Npgsql).
- **Database/**: SQL scripts that define the schema, applied by hand. Postgres 18.

The prototype at https://bogrodnik.github.io/Tower/ is a **visual reference only**, for colors, layout and feel. Don't copy its code or structure, and don't build its features unless asked.

Current state: the header, a footer linking to the database, content and about pages, blank placeholder pages for the home page and every other route (items, builds, news, guides, profile, users and draft), a privacy policy, a not-found page, an eternals page, a spotlight page for each eternal (key art with its name, title, lore and set bonus, then a loadout of item and ability icons, where the chosen one shows its card beside its demonstration video or a placeholder), `GET /api/health`, `GET /api/eternals` and `GET /api/eternals/{slug}`, `/robots.txt` and a `/sitemap.xml` built from the game data, the core data model (eternals, items and abilities, versioned by patch) with `Database/Seed.sql` for the initial data, an in-memory cache of the game data, and an automatic import of each new build from the Arkheron API.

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
- Folder names are camelCase in `Client/` (`components/skeletons`, `utilities/hooks`) and PascalCase everywhere else (`Server/Utilities/Cache`, `Database/Tables`, `Tests/Fixtures`). Game art folders are the exception: they're named by slug.
- In C#, every method has a block body with braces. Never use an expression-bodied method (`=>`). Lambdas are fine.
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
- Use named exports (`export function Header`, imported as `import { Header } from './Header'`). Use a default export only where something requires one, such as a config file (`vite.config.js`) or a module loaded with `React.lazy`.
- `components/` holds reusable UI, and `components/skeletons/` holds reusable skeletons for things like cards and lists (`CardSkeleton`). `pages/` holds route components named `XxxPage.jsx`, registered in `App.jsx` inside the `<Layout />` route. `utilities/` holds hooks and helpers. `assets/` holds files imported from code. Game art has a folder per eternal or item, named by its slug (`assets/eternals/ravah/keyart.webp`, `assets/items/wrath-cleaver/icon.webp`), and components look it up by slug with `import.meta.glob`.
- A component has a single `return`. To choose what it renders, chain ternaries inside it (`isLoading ? <Skeleton /> : items ? <Items /> : null`) rather than returning early or using `if`/`else`.
- Show loading with skeletons (MUI `Skeleton`) shaped like the content they stand in for, not spinners. Give the skeleton's container `role="progressbar"` and an `aria-label` such as "Loading eternals".
- Report errors with toasts, not inline `Alert`s. Call `showToast(message, severity)` from `useToast`. `useApi` already shows one when a request fails, with the `errorMessage` you pass it. All toasts go through `ToastProvider`, which shows them in the bottom right; don't render a `Snackbar` anywhere else.
- Import routing from `react-router`, not `react-router-dom`.
- Style components with the style-object pattern below. Don't use CSS files, the `style` prop or styled-components. MUI 9 removed system props, so `<Box p={2}>` no longer works.
- Call the API with relative `/api/...` URLs.
- Every page renders `<PageMeta>` with its `title` and `description`, which React puts in the document head. A page with a fixed address, such as `/items`, is listed in `SitemapController`. A page whose addresses come from data, such as `/items/{slug}`, passes `noIndex` until it's designed. Then drop `noIndex` and add the query that lists its paths to `SitemapController`. Private pages, such as `/profile`, always pass `noIndex` and stay out of the sitemap.
- `public/robots.txt` is a static file. It must never disallow `/api`, because crawlers fetch from it to render pages.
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

- Take colors from `theme.palette`: `primary.main`, `secondary.main`, `error.main`, `text.primary`, `text.secondary`, `text.muted`, `background.default`, `background.paper` and `divider`.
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
- Controllers read game data from `GameDataCache`, which holds all of it in memory. There's no background job: the cache goes cold 4 hours after it last checked api.arkheron.net, and the next request checks `items/index.json` again, with concurrent requests waiting on the same check. When its `version` isn't a patch yet, `ArkheronImporter` imports the build and the data is reloaded. Otherwise only the time of the check changes. Edits made straight to the database only show after a restart.
- Enums live in `Enums/` (`Tower.Server.Enums`), not `Models/`.
- JSON writes enums by name (`"Weapon"`), not as numbers, through the `JsonStringEnumConverter` in `Program.cs`.
- Use async throughout and pass `CancellationToken`. Use `AsNoTracking()` for read-only queries.
- Never use `var`; write the type out (`List<EternalVersion> versions = ...`). Target-typed `new()` is fine. `.editorconfig` makes `dotnet format` flag `var` anywhere in `Server/`.
- The connection string is `ConnectionStrings:Tower`. Only the local Docker credentials belong in `appsettings.Development.json`.
- Tests use NUnit in `Tests/`. `TestDatabase` (a `[SetUpFixture]`) starts one Postgres container per run and builds the schema from the `Database/` scripts. `TowerApiFactory` runs the API in memory against it, with `FakeArkheron` in place of the live API (offline unless a test turns it on; online it serves the saved 0.23.0 build in `Tests/Fixtures/Arkheron`) and a `TestClock` tests can move. Tests that commit call `ResetAsync` to empty the tables and the cache.

## Database

- The SQL in `Database/` owns the schema. EF Core only maps onto it. Never use `dotnet ef migrations`, `EnsureCreated` or `Migrate`.
- There's no migrator. Each file holds the current definition of one object: `Database/Enums/<TypeName>.sql`, `Database/Tables/<TableName>.sql` or `Database/Views/<ViewName>.sql`, with no number prefix. To change the schema, edit that file and write the matching `ALTER` for the user to run by hand against each database. Never run it yourself.
- A table script creates only its own table and that table's indexes, and the file is named after the table. Tests build a fresh database from these files: all of `Enums/`, then the tables, each after the tables it `references`, then all of `Views/`.
- A view script is a single `create or replace view`, so rerunning the file applies a change. Views read only tables, never other views. Each one gets a read-only entity in `Server/Models/Entities` mapped with `ToView`.
- `Database/Seed.sql` loads the initial game data (patch 0.23.0, the Arkheron API build it came from) as a single DO block, run once on an empty database. It also has the history of each eternal and item back to 0.16.0, worked back from the patch notes at arkheron.com/en_US/news, so each one's latest version is still the 0.23.0 build. A test runs it, so a schema change must update it too.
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
- Each new Arkheron build becomes a patch named after its version. The importer writes a version only for what changed and carries over what the API doesn't have: `DamageText`, `UpgradeEffect`, an eternal's `Title` and `Description`, and `IsActive`. It never changes glossary definitions, and new eternals and items start out of the game. Its mapping (mechanic names, stats from `cooldownSeconds`, `ammo` and the rest) must reproduce `Seed.sql`; `Import_WritesNoVersions_WhenTheBuildChangedNothing` fails if it doesn't, and `Import_LosesNothing_WhenTheBuildChangesEverything` checks nothing curated is lost.
- The "latest version" rule lives in the `Latest...Versions` views (`LatestItemVersions`), which point each entity at its current version. Query through them rather than ordering versions in C#.

## Privacy policy

The policy in `Client/src/pages/privacy/PrivacyPolicyPage.jsx` must stay true. Today it promises that Tower:

- has no accounts, sign-ups or forms
- uses no cookies, analytics, ads or other tracking
- stores nothing in the browser
- serves its own fonts, images and videos, so the browser contacts no other service
- has visitors' IP addresses and browser details only in Railway's request logs

It also promises to change before Tower starts collecting anything. So the policy update ships in the same change as the feature that needs it, never after.

- When planning a feature, check it against that list. If it breaks a promise, the policy update is a step in the plan.
- Changes that need an update include: accounts or sign-in; cookies, `localStorage` or `sessionStorage`, even for a UI preference; analytics or error tracking; third-party scripts, fonts, embeds or CDNs; anything users submit, such as builds, guides or comments; email; logging personal data on the server; and any new service that handles visitors' data.
- When accounts arrive, the policy must cover:
  - what's stored for each account, why, and for how long
  - which sign-in provider is used and what it shares
  - what's public, such as `/users/{id}`, builds and guides
  - how to delete an account and its data
- Every update moves the "Last updated" date to the day the change ships, and updates the list above to match.
- Don't promise anything the code doesn't do. Point out changes that may need a legal review, such as new personal data or a new service that handles it, rather than deciding them yourself.

## Configuration and deployment

- The site lives at https://towerdb.gg. `Client/public/robots.txt`, `PageMeta` and `SitemapController` each write the domain out, so a domain change means updating all three.
- The app ships as one container (`Dockerfile`). The API serves the built client from `wwwroot` and returns `index.html` for any route that isn't an API route or a file, so client routes work on refresh. Unknown `/api` routes return 404.
- Postgres runs as its own Railway service with no public access, reached only over the private network. It is never part of the app image. Schema changes aren't part of a deploy: they're applied to it by hand, before the code that needs them ships.
- If Server gains a reference to a new project, add that project's `.csproj` to the restore step in the `Dockerfile`.
- Configuration comes from appsettings plus environment variables (`Section__Key`). There's no `.env` file. A new setting gets a key in `appsettings.json` (empty if it's a secret), `dotnet user-secrets` for local secrets, and a Railway variable for production. Document it in the README's Configuration table.
- Never commit secrets, and never put them in the `Dockerfile` or in `VITE_*` variables. Vite compiles those into the public JavaScript.

## Git and CI

- The default branch is `main`. `.github/workflows/ci.yml` runs on pushes to `main` and on every pull request.
- npm and NuGet packages are pinned through `package-lock.json` and exact `Version` attributes. When adding packages, prefer releases that are at least two weeks old.
