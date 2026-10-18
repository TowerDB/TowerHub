# CLAUDE.md

## Project

Tower is the Arkheron database and community hub. It's a monorepo with three parts:

- **Client/**: React 19 + Vite + MUI 9 + React Router 8. JavaScript only, never TypeScript.
- **Server/**: ASP.NET Core Web API on .NET 10 with controllers and EF Core (Npgsql).
- **Database/**: SQL scripts plus a small C# console app that applies them with DbUp. Postgres 18.

The prototype at https://bogrodnik.github.io/Tower/ is a **visual reference only**, for colors, layout and feel. Don't copy its code or structure, and don't build its features unless asked.

Current state: scaffold only, made up of the header/footer shell, a blank home page and `GET /api/health`.

## Commands
test
```sh
docker compose up -d                  # local Postgres on :5432
dotnet run --project Database         # apply new SQL scripts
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

- Use function components with default exports, one component per file. Component files are PascalCase (`Header.jsx`); hooks and helpers are camelCase (`useTheme.js`).
- `components/` holds reusable UI. `pages/` holds route components named `XxxPage.jsx`, registered in `App.jsx` inside the `<Layout />` route. `utilities/` holds hooks and helpers. `assets/` holds files imported from code.
- Import routing from `react-router`, not `react-router-dom`.
- Style components with the style-object pattern below. Don't use CSS files, the `style` prop or styled-components. MUI 9 removed system props, so `<Box p={2}>` no longer works.
- Call the API with relative `/api/...` URLs.
- Tests use Vitest + Testing Library, in `*.test.jsx` files next to the code. Query by role or text. Import `describe`/`it`/`expect` from `vitest`, because globals are off.

### Component styling

Keep JSX markup free of style values. Each component builds its styles from the theme in a `getStyles(theme)` function below the component, with one key per element or section (`root`, `header`, `card`), and applies them with `sx`:

```jsx
export default function ItemCard({ item }) {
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
- `theme.tokens` holds values MUI has no slot for: `layout` (maxWidth, gutter, pageY, sectionGap, headerHeight), `shadows` (glows), `gradients`, `radius`, and the raw `colors` and `fonts`.
- Read the theme with `useTheme` from `src/utilities/useTheme`. ESLint blocks MUI's own `useTheme`.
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

- Folder names are lowercase (`controllers`, `models`, `accessors`, `utilities`) and namespaces are PascalCase (`Tower.Server.Accessors`).
- Requests flow controller → accessor → `TowerDbContext`. Controllers only deal with HTTP: routing, validation and status codes. They never use the DbContext directly. Accessors own the queries and are registered in `Program.cs` with `AddScoped`.
- Controllers use `[ApiController]` and `[Route("api/[controller]")]`, and every route lives under `/api`.
- `models/` holds entity classes that map 1:1 to tables, plus request/response models. Never return entities from a controller; map them to response models first.
- Use async throughout and pass `CancellationToken`. Use `AsNoTracking()` for read-only queries.
- The connection string is `ConnectionStrings:Tower`. Only the local Docker credentials belong in `appsettings.Development.json`.
- Tests use NUnit in `Tests/`. `TestDatabase` (a `[SetUpFixture]`) starts one Postgres container per run and applies every Database script. `TowerApiFactory` runs the API in memory against it.

## Database

- The SQL in `Database/` owns the schema. EF Core only maps onto it. Never use `dotnet ef migrations`, `EnsureCreated` or `Migrate`.
- Each change is a new script: `Database/enums/NNNN_description.sql` or `Database/tables/NNNN_description.sql`, with 4-digit numbers counted per folder. Scripts are embedded resources that run in name order, so all of `enums/` runs before `tables/`.
- **Once a script is merged, never edit, rename or delete it.** Write a new script instead.
- Use snake_case names: plural tables (`items`), singular enum types (`item_rarity`). `UseSnakeCaseNamingConvention()` maps C# names to these, for example `DbSet<Item> Items` → `items`.
- Default primary key: `id bigint generated always as identity primary key`. Use `timestamptz` for timestamps.
- A Postgres enum needs three things: `CREATE TYPE` in `enums/`, a matching C# enum in `Server/models`, and a registration in `Program.cs`: `UseNpgsql(..., o => o.MapEnum<ItemRarity>("item_rarity"))`.
- Each script runs in its own transaction. A value added with `ALTER TYPE ... ADD VALUE` can't be used until that transaction commits, so put it in its own script.

## Configuration and deployment

- The app ships as one container (`Dockerfile`). The API serves the built client from `wwwroot` and returns `index.html` for any route that isn't an API route or a file, so client routes work on refresh. Unknown `/api` routes return 404.
- Postgres runs as its own Railway service with no public access, reached only over the private network. It is never part of the app image. The image contains the migrator from `Database/` at `/app/migrator`, which Railway runs as the pre-deploy command so new SQL scripts deploy automatically.
- If Server gains a reference to a new project, add that project's `.csproj` to the restore step in the `Dockerfile`.
- Configuration comes from appsettings plus environment variables (`Section__Key`). There's no `.env` file. A new setting gets a key in `appsettings.json` (empty if it's a secret), `dotnet user-secrets` for local secrets, and a Railway variable for production. Document it in the README's Configuration table.
- Never commit secrets, and never put them in the `Dockerfile` or in `VITE_*` variables. Vite compiles those into the public JavaScript.

## Git and CI

- The default branch is `main`. `.github/workflows/ci.yml` runs on pushes to `main` and on every pull request.
- npm and NuGet packages are pinned through `package-lock.json` and exact `Version` attributes. When adding packages, prefer releases that are at least two weeks old.
