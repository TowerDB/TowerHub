# CLAUDE.md

## Project

Tower is the Arkheron database and community hub (https://towerhub.io). It's a monorepo:

- **Client/**: React 19 + Vite + MUI 9 + React Router 8. JavaScript only, never TypeScript.
- **Server/**: ASP.NET Core Web API on .NET 10 with controllers and EF Core (Npgsql).
- **Database/**: Versioned SQL migrations (schema and seed) applied by Flyway. Postgres 18.

The prototype at https://bogrodnik.github.io/Tower/ is a **visual reference only**, for colors, layout and feel. Don't copy its code or structure, and don't build its features unless asked.

Features: eternals, items, news (imported from Steam), guides (Markdown), builds, Steam sign-in, a sitemap, and game data versioned by patch and imported from the Arkheron API. Read the code for details.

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

Don't verify changes by hand: no screenshots, no starting the app or dev servers, no calling endpoints. The user does that.

## Coding standards

- Keep comments short. Only explain a reason, constraint or gotcha, never what the code does.
- Always use braces for `if`, `else`, `for` and `while`, even around one statement, with the body on its own line. This applies to C# too.
- Folders are camelCase in `Client/` (`components/skeletons`) and PascalCase elsewhere (`Server/Utilities/Cache`). Game art folders are named by slug.
- JavaScript: end every statement with a semicolon, and put `else` / `else if` on a new line after the closing brace (`}` newline `else {`).
- C#:
  - Every method has a block body. No expression-bodied methods (lambdas are fine).
  - Never use `var`, anywhere (including `Tests/`, `foreach`, `using`, lambdas). Target-typed `new()` is fine.
  - A method never returns a tuple; declare a record.
  - A type declares fields, properties and nested types first, then constructors and methods.

## Client

- Function components, one per file, with named exports (default only where required, e.g. `vite.config.js`). Exceptions: a skeleton can be local to the module it stands in for, and a part only one component uses can share its file. Component files are PascalCase; hooks and helpers are camelCase, hooks in `utilities/hooks/`.
- A prop holding a component or JSX element is PascalCase (`Icon={StarIcon}`).
- Layout: `components/` (reusable UI, `components/skeletons/`), `pages/` (`XxxPage.jsx`, registered in `routes.js` under `Layout`, loaded through the route's `lazy`; no `React.lazy` or `Suspense` for pages), `utilities/`, `assets/`. Game art lives in `assets/eternals/{slug}/` and `assets/items/{slug}/`, looked up by slug with `import.meta.glob`.
- A component has a single `return`. Choose what to render with chained ternaries, not early returns or `if`/`else`.
- Loading: MUI `Skeleton` shaped like the content, never spinners. The container gets `role="progressbar"` and an `aria-label` ("Loading eternals").
- Errors: toasts via `showToast(message, severity)` from `useToast`, never inline `Alert`s or a `Snackbar` outside `ToastProvider`. A failed `api` request already toasts, so don't toast it again.
- Import routing from `react-router`, not `react-router-dom`.
- API: relative `/api/...` URLs, always through `api` in `utilities/api.js`, grouped by resource (`api.guides.create`). Read with `useApi(load, key)` (returns `{ data, error, isLoading, setData }`); call writes from event handlers. A failed request throws an error with the API's reason as `message` and the response `status`. A status the caller handles itself (e.g. a 404) goes in that request's `expected` list and shows no toast. Catch a failed write only to reset state.
- Filtered lists: the server filters and pages them. Call `useFilters(config, { pageSize, load })`, where `load(query, signal)` resolves to `{ items, total }`, and pass the result to `FilterGrid` as `filters`, with what the variant draws in `display`. Every filter lives in the address under its key, left out at its initial value, so a link like `/builds?author=Ravah` opens the list filtered; the sort is `?sort=` through `useSortParam`.
- Markdown written by users renders with `MarkdownBody` (`components/markdown/`). Never add `rehype-raw`; every link and image goes through `resolveLink`. `MarkdownReference` (the editor's cheat sheet) must list what `MarkdownBody` renders, so change both together. `ArticleForm`'s `isRestricted` (a user without `canUseRichMarkdown`) leaves images and links off this site out of the reference and hides `EmbedCard`. The preview still renders them, as only saving is refused.
- `ArticleForm` is the layout guides and news share, with `ArticleHeader` (title, summary, then any `children`) on top and the body under the Write tab. The caller holds the fields, both `GuideForm` and `NewsForm` in `useArticle` (news is one untitled body section). Without a `Body` only the header shows, so a new guide has no tabs, reference or buttons until its template is chosen. `BuildForm` uses `ArticleForm` too: its name, tags and loadout stay its own state in the `Header`, and only the summary is in `useArticle`, as one untitled body section. Its loadout can't be marked by a refused save, so `canSave` disables Publish until the build can be saved.
- Guide templates live in `pages/guides/templates/`, listed in `guideTemplates.js`. A template is a JSX element: a `GuideTemplate` with `GuideSection`s as direct children (`title`, `maxLength`, `hint`, `required`). Each template is a subcategory of a category (Eternal, General or Community), and those two pick the template `GuideForm` renders in its body. They're client-side configuration: the subcategory is never stored. `GuideForm`'s `category` and `subcategory` props hard-code a choice, which then isn't offered as an autocomplete in the header (`NewGuidePage` hard-codes Community for anyone but an admin, and `GuidePage` a saved guide's `subcategory`, which settles its category too). Sections join into `Guides.Body` as `## Title` Markdown, and an empty one is left out. Which template a guide used isn't stored, so a saved guide finds it by its headings (`findGuideTemplate`): templates that can apply to the same guide need different section titles, renaming a section needs a data fix, and a body that fits none shows only in a Community: General guide, whose one untitled section (no `title`, so no heading) takes any body. An author's own headings in a section start at `###`. Section limits and required sections are enforced only here; the API caps the whole body (`ArticleRequest.MaxBodyLength`).
- `useArticle` holds a guide or news form's state, shared through `ArticleContext`. Each input (title, summary, a choice, a section) joins it with `useArticleSection`, which counts it only while mounted. A body belongs to its template, so changing the category or subcategory wipes it (`clearBody`). `sanitizers` (a trim by default) run before `validators` and before saving. Its `isRestricted` option refuses rich Markdown in every body section, showing what to remove under the input. A `hint` is the input's placeholder; only an error and the character count go under it, news included. Publish stays clickable: a refused save marks what's missing and `ArticleForm` focuses the first `aria-invalid` input. Save draft (guides only) waits until something is written (`hasContent`), then refuses the same way.
- Every page renders `<PageMeta>` with `title` and `description`. A fixed-address page is listed in `SitemapController`. A data-driven page (`/items/{slug}`) passes `noIndex` until designed, then drops it and adds its path query to `SitemapController`. Private pages (`/profile`) always pass `noIndex` and stay out of the sitemap.
- `public/robots.txt` is static. It must never disallow `/api`; it disallows `/profile` and `/users/`.
- The signed-in user comes from `useCurrentUser` (`CurrentUserProvider` loads `/api/users/me` once; a 401 means signed out). `user.username` is null until chosen in `UsernameForm`, whose pattern must match `SetUsernameRequest.Pattern`. Sign-in is a plain link to `/api/auth/steam/login?returnUrl=...`, never a fetch.
- Tests: Vitest + Testing Library in `*.test.jsx` next to the code. Query by role or text. Import `describe`/`it`/`expect` from `vitest` (globals are off).

### Styling

Keep JSX free of style values. Each component builds styles from the theme in a `getStyles(theme)` function below it, one key per element, applied with `sx`:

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

- No CSS files, `style` prop, styled-components or MUI system props (`<Box p={2}>` no longer works). Props that choose a variant or behavior (`variant`, `component`, `position`) stay in the markup; anything that's CSS goes in the style object.
- Dark mode only, theme in `src/utilities/theme.js`. **Never hardcode colors, fonts, px spacing, radii or shadows.** A new design value goes into `theme.js` first, and a style repeated across the app becomes a `components` override there.
- Colors: `theme.palette` (`primary.main`, `secondary.main`, `warning.main`, `error.main`, `text.primary|secondary|muted`, `background.default|paper`, `divider`). `text.muted` is just under WCAG AA, so use it only for de-emphasized text.
- Spacing is in MUI units (1 = 8px). `borderRadius: 1` is 6px; `tokens.radius.sm|lg` give 3px or 10px.
- Typography: the `variant` prop. `h1`–`h6` are Rajdhani, `body1`/`body2`/`caption` are Inter, `brand` is the TOWER wordmark.
- `theme.tokens` holds `layout`, `shadows`, `gradients`, `radius`, `motion`, `colors` and `fonts`.
- Animate with `tokens.motion` keyframes through `animation`; for arrivals spread `entrance(theme, order)` from `utilities/motion.js`. Keyframes use `translate`/`scale`, not `transform`. Reduced motion is handled in the theme, so don't check it.
- Use `useTheme` from `src/utilities/hooks/useTheme` (ESLint blocks MUI's).
- `Layout` wraps pages in a `<Container>` that sets the max width and gutters, so pages add no horizontal padding.

### Mobile first

- Base styles are the 375px phone layout; widen with responsive values (`flexDirection: { xs: 'column', md: 'row' }`) or `theme.breakpoints.up`. Avoid `breakpoints.down` and `useMediaQuery`.
- Default MUI breakpoints only (sm 600, md 900, lg 1200, xl 1536).
- Touch targets at least 44×44px, nothing hover-only, nothing scrolling horizontally at 320px (wide content scrolls in its own container).
- Use `dvh`, not `vh`. `viewport-fit=cover` is on, so edge-pinned elements pad with `env(safe-area-inset-*)`.

## Server

- Namespaces follow the folder path (`Server/Utilities/Cache` → `Tower.Server.Utilities.Cache`).
- Flow is controller → accessor → `TowerDbContext`. Controllers handle only HTTP (routing, validation, status codes) and never touch the DbContext. Accessors own the queries and are registered with `AddScoped` in `Program.cs`.
- Accessors project into response models with `Select`, not `Include` plus mapping. A projection used more than once is a static `Expression<Func<...>>` in `Utilities/Expressions.cs`, or an `IQueryable` extension in `Utilities/Extensions/` (e.g. `EternalExtensions.SelectDetails`). Extensions never take the DbContext; they use navigations like `Item.Latest`.
- Controllers use `[ApiController]` and `[Route("api/[controller]")]`; every route is under `/api` except `SitemapController` (`/sitemap.xml`).
- An action that needs a user takes `[SignedIn]`, never `[Authorize]`: it answers 401 for no cookie or a deleted account, and the action reads `SignedInUser`. Actions open to everyone call `GetCurrentUserAsync`, which is null when signed out.
- Content writes (guides, builds, news, comments, ratings) refuse a signed-in user who isn't allowed with a bare `NotFound()`, never a 403 or a reason, so a refusal can't be told from a missing target. The client hides what a user can't do and explains it itself. Signed out stays 401, which `api` relies on.
- `Models/Entities/` maps 1:1 to tables and views, `Models/Responses/` holds response models, `Models/Arkheron/` the Arkheron API payloads. Never return entities. Enums live in `Enums/`.
- JSON writes enums by name via `JsonStringEnumConverter` in `Program.cs`.
- Async throughout with `CancellationToken`; `AsNoTracking()` for read-only queries.
- Connection string is `ConnectionStrings:Tower`; only local Docker credentials go in `appsettings.Development.json`.
- **Game data cache:** controllers read from `GameDataCache`, which holds everything in memory. No background job: it goes cold 4 hours after its last check of api.arkheron.net, the next request rechecks `items/index.json` (concurrent requests share one check), and if `version` isn't a patch yet `ArkheronImporter` imports it and the data reloads. Direct database edits only show after a restart.
- **News:** no background job. `NewsAccessor` waits on `NewsCache`, which checks Steam once 30 minutes have passed. `SteamNewsImporter` reads back from the newest announcement until it hits one it has, converts BBCode to Markdown (`SteamMarkupExtensions`), and saves it as an article by Arkheron Official. Admins post TowerHub's own news at `/news/new` (`CurrentUser.IsAdmin`), always as TowerHub Official in the `News` category, so no slug may be `new` (`GetTakenSlugsAsync`). Admins edit and delete only TowerHub Official's articles (`NewsAccessor.IsTowerHubArticleAsync`), never Steam's, which the next import would overwrite; an edit keeps the slug. Guides and news share `ArticleRequest` and the client's `ArticleForm`, `ArticleHeader` and `ArticleControls`.
- **Sign-in:** Steam OpenID plus the `towerhub.auth` cookie. `SteamSignIn` saves the user via `UserAccessor` and leaves only the `Id` in the cookie (`ClaimTypes.NameIdentifier`). Read role and ban from `Users` on each request, never from claims. Encryption keys live only in the container, so each deploy signs everyone out (by design; never persist them). A 401 makes `api` tell `CurrentUserProvider`, which shows the user signed out.
- **Official accounts:** TowerHub Official and Arkheron Official are added by `V1__Initial.sql` with made-up Steam IDs 1 and 2, so no one can sign in to them. Tests that delete users keep them (`user.SteamId > 2`).
- **Usernames:** null until chosen. `UserAccessor.SetUsernameAsync` sets it only while null, so it never changes. 3–20 ASCII letters, numbers, underscores or hyphens, unique case-insensitively. `UserAccessor.ReservedUsernames` (ignoring case, `_` and `-`) count as taken. Anything shown or published under a user's name must refuse a user with no username.
- **Guides:** each has a `Category`. Admins write the few General and Eternal guides and anyone with a username writes Community ones (`CurrentUser.CanWriteGuide`); banned users can't. To give a General or Eternal guide another author, change `Guides.AuthorId` in the database (the new author needs a username, and `GuideCache` can show the old one for up to 1 hour). An author edits their own guides and an admin anyone's (`CanEditGuide`), but only an admin deletes a published General or Eternal guide (`CanDeleteGuide`). Category is set when a guide is started and never changes. A guide has no link to an eternal: an Eternal guide says which one in its title and text. `GuidesController` reads this from the database every request.
- **Drafts:** a guide with `IsPublished` false, seen only by its author, not even an admin, through `/api/guides/drafts` and the My Drafts feed on `/profile`. Anything that reads guides must leave drafts out (lists, authors, search, the sitemap, comments, ratings, reports). A draft needs a title and a body, as a body is how it shows its template. `PUT /api/guides/{id}` publishes one and dates it then; until that, its `PublishedAt` is when it was started. A published guide never goes back to being a draft.
- **Slugs:** guides are read, written and deleted by slug (`GuideCache` is keyed by it, ignoring case), builds like news are read by slug and written by `Id`, and comments, ratings and reports stay on `Id`. `Slugs.Claim` makes a slug from the title or name when it's created, adding -2, -3 and so on when it's taken, and it never changes after that, not when the title is edited and not when a draft is published. A title with nothing a slug can hold uses `guide` or `build`. `ReservedSlugs` in `GuideExtensions` and `BuildExtensions` keep clear of `/guides/new`, `/builds/new` and the API's literal routes, so a new literal route under `/api/guides` or `/api/builds` goes there too. `BuildCache` stays keyed by `Id`, so a build read finds the `Id` first (`FindIdAsync`).
- **Builds:** any user with a username publishes; an author edits and deletes their own, an admin anyone's (`CurrentUser.CanPublish`, `CanManage`). Banned users can't. The summary is Markdown, 1–3000 characters. Every save locks the build to the current patch. `BuildsController` checks each item is in its slot and in the game (its own latest version is active). An eternal leaving rotation doesn't remove its items or make a build outdated or obsolete.
- **Rich Markdown:** images (even from this site), embeds and links off this site in a community guide or a build are for creators and admins (`CurrentUser.IsRestrictedFrom`, `IsRestrictedFromGuideBody`; the client's `canUseRichMarkdown`). General and Eternal guides and news have no limit. The one saving counts, not the author, so an admin can add them to anyone's work; each save is checked, drafts too, and what's already stored stays until its next save, which must then remove it. `RichMarkdown` matches the raw text rather than parsing it, as a parser here could disagree with the client's, and finds too much rather than too little (a URL in a code span counts). A refusal is a bare 404, so `findRichMarkdown` in the client uses the same pattern to explain it first: change both together, with the cases in `RichMarkdownTests` and `markdown.test.js`. The pattern relies on `resolveLink` letting only http, https, mailto and web addresses with no protocol off this site, so anything else it lets through goes in both.
- **Comments:** on news articles, guides and builds, each with its own table (`NewsComments`, `GuideComments`, `BuildComments`) so a deleted target takes its comments with it. `CommentsController` serves all three at `/api/comments/{news|guides|builds}/{id}`; news is addressed by article `Id`, not slug. Plain text, 1–500 characters. Replies sit one level deep: a reply to a reply is saved under the top-level comment. Anyone with a username who isn't banned comments (`CurrentUser.CanPublish`); only the author edits (`CanEditComment`), the author or an admin deletes (`CanManage`). Deleting a comment removes every reply under or answering it (`ParentId` and `ReplyToId` cascade), and the response says how many (`CommentRemoval`); the client's `removeComment` mirrors this.
- **Ratings:** 1–5 on guides and builds only (`GuideRatings`, `BuildRatings`), one per user, changeable, at `/api/ratings/{guides|builds}/{id}`. Authors can't rate their own work and banned users can't rate, but no username is needed. The average and count are derived on read, never stored, and kept out of the guide and build caches, except that the first page of the Trending and Top lists is cached for 30 minutes (`GuideCache`, `BuildCache`), as sorting by them is costly. A save, delete or ban drops those pages; a new rating, comment or guide only shows once they expire.
- **Reports:** users report guides, builds and comments at `/api/reports/{target}/{id}` (`ReportTarget`; one table per target, `GuideReports` through `BuildCommentReports`), counted once per user. No username is needed; authors can't report their own and banned users can't report. The client hides Report from whoever can already delete it and remembers sent reports in localStorage (`utilities/content/reports.js`). Admins review the `ReportTallies` view, most reported first, at `/reports` (`CurrentUser.IsAdmin`); dismissing deletes all of an item's reports. The view's `Target` is text, not an enum, so a new kind of report only changes the view.
- **Bans:** admins in good standing ban from `/users/{id}` (`CurrentUser.IsAdmin`, `UserAccessor.BanAsync`), never an admin or TowerHub's own accounts. `BanRequest` deletes only what's checked (their comments and ratings, their guides and builds) in the same transaction, and dropping guides and builds empties `GuideCache` and `BuildCache`. `UserProfile.CanBan` tells the client to show the button.
- **History:** `GameDataCache` loads every version once through `HistoryAccessor` and builds the changelogs and a `GameTimeline`. `GameTimeline` reads an item as of any patch and diffs it against its latest, which is how a build gets its locked-in items and what changed since.
- **Changelogs** are derived, never stored. Each version becomes an `IVersionSnapshot` of `Fact`s, `FactDiff` compares consecutive versions, and `ChangelogBuilder` groups by patch. To give something a changelog, write a snapshot. Snapshots omit what players don't see (e.g. `IconPath`), and the first patch on record counts as nothing new.
- **Tests** use NUnit in `Tests/`. `TestDatabase` (a `[SetUpFixture]`) starts one Postgres container per run and builds the schema from the migrations, leaving out the seed. `TowerApiFactory` runs the API in memory with `FakeArkheron` (offline unless turned on; online it serves the saved 0.23.0 build in `Tests/Fixtures/Arkheron`), `FakeSteam` (offline unless turned on) and a movable `TestClock`. Tests that commit call `ResetAsync`, which empties the tables except TowerHub's own accounts, and the caches.

## Database

- The SQL in `Database/Migrations/` owns the schema; EF Core only maps onto it. Never use `dotnet ef migrations`, `EnsureCreated` or `Migrate`, and don't hand-roll a runner. Flyway applies each new file in its own transaction (locally via `docker compose up -d`, on Railway via a separate service built from `Database/Dockerfile`). The API never migrates. Don't run migrations against a real database.
- Files are `V3__AddNewsSlug.sql` and so on, in version order. A shipped migration is never edited: add the next file with the `ALTER`, and update the entity and `DbSet`. Write each so the previous code still works with it, since that code serves until the deploy finishes.
- `V1__Initial.sql` is the whole schema plus TowerHub's own accounts. Change a view with `create or replace view` in a new migration. Views read only tables, never other views, and each gets a read-only entity mapped with `ToView`.
- `V2__Seed.sql` loads patch 0.23.0 as one DO block, plus each eternal's and item's history back to 0.16.0 from the patch notes at arkheron.com/en_US/news. Tests load it with `TestDatabase.SeedAsync`, so schema changes must keep it working.
- **Naming:** PascalCase with no underscores for plural tables (`Items`), columns, singular enum types (`ItemSlot`), enum values, and declared constraints and indexes (`"ItemsEternalIdIndex"`). Postgres's generated names for primary keys, foreign keys and single-column `unique` are fine. Always double-quote names, in scripts and raw SQL; no naming convention is configured because EF's defaults match.
- **Keys:** `"Id" integer generated always as identity primary key` (`integer`, not `bigint`). `Eternals.Id` is the game's E number (E04 → 4), set explicitly. Timestamps are `timestamptz`.
- **Normalization:** no either/or nullable foreign keys (owners point at the shared row, e.g. `Eternals.AbilityId`, `ItemAbilities`). Prefer a column only some rows use over a subtype table (`ItemVersions.MaxStackCount`). Optional numbers varying by ability level are `AbilityStats` rows with a `Unit`, not nullable columns. Don't store what can be derived.
- **Enums** need `CREATE TYPE` in `Enums/`, a C# enum in `Server/Enums` with member names matching the values exactly, and `.MapEnum<ItemSlot>("ItemSlot", nameTranslator: keepNames)` in `Program.cs` (without the null translator Npgsql expects snake_case). A value from `ALTER TYPE ... ADD VALUE` can't be used in the same transaction.
- **Versioning:** each entity has an identity table (`Eternals`, `Items`, `Abilities`) and a `...Versions` table. A version row is written only for a patch that changed something; the state as of a patch is each entity's latest version on or before it. An `AbilityVersions` row is a full snapshot (levels, stats and mechanics hang off it). Fix data-entry mistakes in place; only real game changes get a new version. The "latest version" rule lives in the `Latest...Versions` views, so query through them rather than ordering in C#.
- **Importer:** each new Arkheron build becomes a patch named after its version, with a version written only for what changed. It carries over what the API lacks (`DamageText`, `UpgradeEffect`, an eternal's `Title` and `Description`, `IsActive`), never changes glossary definitions, and starts new eternals and items out of the game. Its mapping must reproduce `V2__Seed.sql`; `Import_WritesNoVersions_WhenTheBuildChangedNothing` and `Import_LosesNothing_WhenTheBuildChangesEverything` guard this.
- **Builds** lock in the game as of their `PatchId` (the current patch at last save). Read their items, abilities and set bonuses as of that patch, never the latest; comparing with the latest shows what changed since. A build has no history of its own.

## Privacy policy

`Client/src/pages/privacy/PrivacyPolicyPage.jsx` holds the policy as a `sections` array. The owner maintains the wording; don't check features against it, bring it up, or add policy updates to plans unless asked.

## Deployment

- One container (`Dockerfile`): the API serves the built client from `wwwroot` and returns `index.html` for any non-API, non-file route. Unknown `/api` routes return 404. If Server references a new project, add its `.csproj` to the Dockerfile's restore step.
- `Client/public/robots.txt`, `Client/index.html` (`og:url`, `og:image`), `PageMeta` and `ClientPageRenderer.SiteUrl` (which `SitemapController` also uses) each write the domain out, so a domain change updates all of them.
- **Link previews:** crawlers don't run the client, so the fallback route serves `index.html` through `ClientPageRenderer`, which swaps the title and the `og:` tags for the page's own (`ClientPageResolver`: eternals, items, guides, builds and news by slug). An unknown slug or a draft still gets the client but with a 404 status; other addresses stay the client's to judge. `index.html`'s tags must stay on one line with `content` last, and `og-image.webp` in `public/` is the default image.
- Railway ends HTTPS at its proxy, so the app trusts `X-Forwarded-Proto` and `X-Forwarded-Host` (only that proxy can reach it). Steam's return address and the cookie's `Secure` flag depend on it.
- Postgres is its own private Railway service, never in the app image. Railway doesn't order services, so a migration may finish after the new code starts. Railway settings are set in the dashboard, not a `railway.json`.
- Config comes from appsettings plus environment variables (`Section__Key`); there's no `.env`. A new setting gets a key in `appsettings.json` (empty if secret), `dotnet user-secrets` locally, a Railway variable in production, and a row in the README's Configuration table.
- Never commit secrets or put them in the `Dockerfile` or `VITE_*` variables (Vite compiles those into public JavaScript).

## Git and CI

- Default branch is `main`. `.github/workflows/ci.yml` runs on pushes to `main` and every pull request.
- Packages are pinned via `package-lock.json` and exact NuGet `Version` attributes. Prefer releases at least two weeks old.
