using Tower.Server.Models.Builds;
using Tower.Server.Models.Entities;
using Tower.Server.Models.Responses;
using Tower.Server.Utilities.Changelogs;

namespace Tower.Server.Utilities.Extensions;

public static class BuildExtensions
{
    /// <summary>The slug of a build whose name has nothing a slug can hold.</summary>
    public const string FallbackSlug = "build";

    /// <summary>The client's /builds/new and the API's /api/builds/authors would hide a build with one of these.</summary>
    public static readonly string[] ReservedSlugs = ["new", "authors"];

    public static IQueryable<BuildRow> SelectRows(this IQueryable<Build> builds)
    {
        return builds.Select(build => new BuildRow(
            build.Id,
            build.Slug,
            build.AuthorId,
            build.Author.Username!,
            build.Name,
            build.Summary,
            build.PatchId,
            build.Tags.OrderBy(tag => tag.Tag).Select(tag => tag.Tag).ToList(),
            new BuildItems(build.CrownId, build.AmuletId, build.FirstWeaponId, build.SecondWeaponId, build.AnchorId, build.ConsumableId),
            build.PublishedAt,
            build.UpdatedAt));
    }

    /// <summary>Keeps builds with at least one item that belongs to the eternal.</summary>
    public static IQueryable<Build> WhereUsesEternal(this IQueryable<Build> builds, string eternalSlug)
    {
        return builds.Where(build => build.Crown.Eternal!.Slug == eternalSlug
            || build.Amulet.Eternal!.Slug == eternalSlug
            || build.FirstWeapon.Eternal!.Slug == eternalSlug
            || build.SecondWeapon.Eternal!.Slug == eternalSlug
            || build.Anchor.Eternal!.Slug == eternalSlug
            || build.Consumable.Eternal!.Slug == eternalSlug);
    }

    /// <summary>Keeps builds that have the item in any slot.</summary>
    public static IQueryable<Build> WhereUsesItem(this IQueryable<Build> builds, string itemSlug)
    {
        return builds.Where(build => build.Crown.Slug == itemSlug
            || build.Amulet.Slug == itemSlug
            || build.FirstWeapon.Slug == itemSlug
            || build.SecondWeapon.Slug == itemSlug
            || build.Anchor.Slug == itemSlug
            || build.Consumable.Slug == itemSlug);
    }

    /// <summary>Reads the build's items as of its patch.</summary>
    public static BuildSummary ToSummary(this BuildRow build, GameTimeline timeline)
    {
        List<int> itemIds = build.Items.ToList();

        return new BuildSummary(
            build.Id,
            build.Slug,
            build.Name,
            build.Author,
            build.Tags,
            build.PublishedAt,
            itemIds.Select(itemId => timeline.ItemSummaryAsOf(itemId, build.PatchId)).ToList(),
            timeline.SetBonusesAsOf(itemIds, build.PatchId));
    }

    /// <summary>Reads the build's items as of its patch, and what has changed since.</summary>
    public static BuildDetails ToDetails(this BuildRow build, GameTimeline timeline, bool canEdit)
    {
        BuildItems items = build.Items;
        List<int> itemIds = items.ToList();

        return new BuildDetails(
            build.Id,
            build.Slug,
            build.Name,
            build.Summary,
            build.AuthorId,
            build.Author,
            build.Tags,
            timeline.VersionOf(build.PatchId),
            build.PublishedAt,
            build.UpdatedAt,
            new BuildLoadout(
                timeline.ItemAsOf(items.Crown, build.PatchId),
                timeline.ItemAsOf(items.Amulet, build.PatchId),
                timeline.ItemAsOf(items.FirstWeapon, build.PatchId),
                timeline.ItemAsOf(items.SecondWeapon, build.PatchId),
                timeline.ItemAsOf(items.Anchor, build.PatchId),
                timeline.ItemAsOf(items.Consumable, build.PatchId)),
            timeline.SetBonusesAsOf(itemIds, build.PatchId),
            timeline.ChangesSince(itemIds, build.PatchId),
            itemIds.Where(itemId => !timeline.IsInGame(itemId)).Select(timeline.NameOf).ToList(),
            itemIds.Where(itemId => timeline.IsInGame(itemId) && !timeline.IsEternalInRotation(itemId)).Select(timeline.NameOf).ToList(),
            canEdit);
    }
}
