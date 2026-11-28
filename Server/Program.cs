using System.IO.Compression;
using System.Text.Json.Serialization;
using Microsoft.AspNetCore.HttpOverrides;
using Microsoft.AspNetCore.ResponseCompression;
using Microsoft.EntityFrameworkCore;
using Npgsql.NameTranslation;
using Tower.Server.Accessors;
using Tower.Server.Enums;
using Tower.Server.Utilities;
using Tower.Server.Utilities.Cache;
using Tower.Server.Utilities.Extensions;
using Tower.Server.Utilities.Pages;

WebApplicationBuilder builder = WebApplication.CreateBuilder(args);

builder.Services.AddControllers().AddJsonOptions(options => options.JsonSerializerOptions.Converters.Add(new JsonStringEnumConverter()));
builder.Services.AddProblemDetails();
// Over HTTPS too, as Railway's proxy forwards plain HTTP and may not compress. Nothing here echoes a secret beside
// input a caller controls, which is what makes compressing HTTPS risky (BREACH).
builder.Services.AddResponseCompression(options => options.EnableForHttps = true);
builder.Services.Configure<BrotliCompressionProviderOptions>(options => options.Level = CompressionLevel.Fastest);
builder.Services.Configure<GzipCompressionProviderOptions>(options => options.Level = CompressionLevel.Fastest);

NpgsqlNullNameTranslator keepNames = new();
builder.Services.AddDbContext<TowerDbContext>((services, options) => options.UseNpgsql(
    services.GetRequiredService<IConfiguration>().GetConnectionString("Tower")
        ?? throw new InvalidOperationException("Connection string 'Tower' is not configured."),
    npgsql => npgsql.MapEnum<ItemSlot>("ItemSlot", nameTranslator: keepNames)
        .MapEnum<Unit>("Unit", nameTranslator: keepNames)
        .MapEnum<DamageKind>("DamageKind", nameTranslator: keepNames)
        .MapEnum<Role>("Role", nameTranslator: keepNames)
        .MapEnum<NewsCategory>("NewsCategory", nameTranslator: keepNames)
        .MapEnum<GuideCategory>("GuideCategory", nameTranslator: keepNames)
        .MapEnum<Tag>("Tag", nameTranslator: keepNames)
        .MapEnum<ClipPlatform>("ClipPlatform", nameTranslator: keepNames)));

builder.Services.AddScoped<HistoryAccessor>();
builder.Services.AddScoped<BuildAccessor>();
builder.Services.AddScoped<ClipAccessor>();
builder.Services.AddScoped<CommentAccessor>();
builder.Services.AddScoped<EternalAccessor>();
builder.Services.AddScoped<GuideAccessor>();
builder.Services.AddScoped<ItemAccessor>();
builder.Services.AddScoped<MechanicAccessor>();
builder.Services.AddScoped<NewsAccessor>();
builder.Services.AddScoped<RatingAccessor>();
builder.Services.AddScoped<ReportAccessor>();
builder.Services.AddScoped<SystemAccessor>();
builder.Services.AddScoped<UserAccessor>();
builder.Services.AddScoped<ShadowRealm>();
builder.Services.AddScoped<ArkheronImporter>();
builder.Services.AddScoped<SteamNewsImporter>();
builder.Services.AddSingleton<GameDataCache>();
builder.Services.AddSingleton<NewsCache>();
builder.Services.AddSingleton<BuildCache>();
builder.Services.AddSingleton<GuideCache>();
builder.Services.AddSingleton<ClipCache>();
builder.Services.AddSingleton<SitemapCache>();
builder.Services.AddSingleton<ClientPageRenderer>();
builder.Services.AddScoped<ClientPageResolver>();
builder.Services.AddSingleton(TimeProvider.System);
builder.Services.AddHttpClient<ArkheronClient>((services, client) =>
{
    client.BaseAddress = new Uri(services.GetRequiredService<IConfiguration>()["Arkheron:BaseUrl"]
        ?? throw new InvalidOperationException("Arkheron:BaseUrl is not configured."));
    // The request that finds the game data cache cold waits for the check, so a slow API can't hold it for long.
    client.Timeout = TimeSpan.FromSeconds(10);
});

builder.Services.AddHttpClient<SteamNewsClient>(client =>
{
    client.BaseAddress = new Uri("https://api.steampowered.com/");
    client.Timeout = TimeSpan.FromSeconds(10);
});

builder.Services.AddHttpClient<DiscordClient>(client => client.Timeout = TimeSpan.FromSeconds(10));

builder.Services.AddHealthChecks().AddDbContextCheck<TowerDbContext>();

builder.Services.AddTowerAuthentication(builder.Configuration);
builder.Services.AddRateLimiting(builder.Configuration);

WebApplication app = builder.Build();

// Railway ends HTTPS at its proxy and forwards plain HTTP. Taking the scheme and host from X-Forwarded-Proto and
// X-Forwarded-Host makes Discord send people back to the public address over HTTPS and marks the sign-in cookie Secure.
// Only Railway's proxy can reach the app, and its address isn't fixed, so any sender is trusted. That makes the
// forwarded host untrusted input, so host filtering runs again after it and rejects any host not in AllowedHosts.
// X-Forwarded-For gives the rate limiter the caller's address. Only the last entry is used (ForwardLimit is 1),
// which the proxy added, so a caller can't pick their own address by sending the header.
ForwardedHeadersOptions forwardedHeaders = new()
{
    ForwardedHeaders = ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto | ForwardedHeaders.XForwardedHost,
};
forwardedHeaders.KnownIPNetworks.Clear();
forwardedHeaders.KnownProxies.Clear();
app.UseForwardedHeaders(forwardedHeaders);
app.UseHostFiltering();
app.UseResponseCompression();
// An unhandled exception answers with a JSON problem and no detail, rather than an empty 500 or, in development, a page of HTML.
app.UseExceptionHandler();

if (!app.Environment.IsDevelopment())
{
    app.UseHttpsRedirection();
    app.UseHsts();
}

// frame-ancestors (with X-Frame-Options for old browsers) stops another site framing this one to trick a signed-in
// admin into clicking Ban or Dismiss. Scripts come only from this site; styles allow inline because MUI injects them.
// Images allow any https address, since users link images in Markdown, and data: for the small files Vite inlines.
// Media allows blob: because the eternal page plays videos from object URLs. Frames allow only the players of the platforms
// ClipLinks reads: YouTube's, Twitch's clip player and Medal's.
// Google Analytics loads from the one inline script in index.html, allowed by its hash (recompute it when that script
// changes), and sends its hits.
const string contentSecurityPolicy = "default-src 'self'; script-src 'self' 'sha256-xaE5s6d8bNOR6VUjkCD1+TK2Oab44Ri2RVcPBgzInKg=' https://www.googletagmanager.com; style-src 'self' 'unsafe-inline'; "
    + "img-src 'self' data: https:; font-src 'self' data:; media-src 'self' blob:; frame-src https://www.youtube-nocookie.com https://clips.twitch.tv https://medal.tv; "
    + "connect-src 'self' https://www.googletagmanager.com https://*.google.com https://*.g.doubleclick.net https://*.google-analytics.com https://*.analytics.google.com; object-src 'none'; "
    + "base-uri 'self'; form-action 'self'; frame-ancestors 'none'";
app.Use(async (context, next) =>
{
    context.Response.Headers.ContentSecurityPolicy = contentSecurityPolicy;
    context.Response.Headers.XFrameOptions = "DENY";
    context.Response.Headers.XContentTypeOptions = "nosniff";
    context.Response.Headers.Append("Referrer-Policy", "strict-origin-when-cross-origin");

    await next();
});

app.UseAuthentication();
// Before authorization, so signed-out writes that get a 401 still count.
app.UseRateLimiter();
// After the rate limiter, so refused requests still count.
app.UseApiAccessRestriction();
app.UseAuthorization();

// Vite names each file it builds into /assets after a hash of its contents, so changed art gets a new
// URL and browsers can keep each file for a year without checking back. MapStaticAssets would have them check back.
app.Use(async (context, next) =>
{
    if (context.Request.Path.StartsWithSegments("/assets"))
    {
        context.Response.OnStarting(() =>
        {
            if (context.Response.StatusCode is StatusCodes.Status200OK or StatusCodes.Status304NotModified)
            {
                context.Response.Headers.CacheControl = "public, max-age=31536000, immutable";
            }

            return Task.CompletedTask;
        });
    }

    await next();
});

app.MapStaticAssets();
app.MapControllers();
app.MapHealthChecks("/api/health");

app.MapFallback("/api/{**path}", () => Results.NotFound());
app.MapFallback("/assets/{**path}", () => Results.NotFound());
// Browsers check index.html on every visit, so after a deploy they ask for its new /assets files
// rather than old ones the deploy removed. An address that names nothing, such as an unknown guide,
// still gets the client, which shows its own not found page, but with the status crawlers need.
app.MapFallback(async (HttpContext context, ClientPageResolver resolver, ClientPageRenderer renderer) =>
{
    if (!HttpMethods.IsGet(context.Request.Method) && !HttpMethods.IsHead(context.Request.Method))
    {
        return Results.NotFound();
    }

    string path = context.Request.Path.Value ?? "/";
    PageHead head = await resolver.ResolveAsync(path, context.RequestAborted);
    string? html = renderer.Render(head, path);
    if (html is null)
    {
        return Results.NotFound();
    }

    context.Response.Headers.CacheControl = "no-cache";
    return Results.Text(html, "text/html; charset=utf-8", statusCode: head.Exists ? StatusCodes.Status200OK : StatusCodes.Status404NotFound);
});

app.Run();
