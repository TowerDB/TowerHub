using Tower.Server.Models.Histories;
using Tower.Server.Models.Responses;

namespace Tower.Server.Utilities.Extensions;

public static class GameHistoryExtensions
{
    /// <summary>Each eternal's changelog, by slug: what each patch changed about the eternal, its core ability and its items.</summary>
    public static Dictionary<string, List<ChangelogPatch>> ToEternalChangelogs(this GameHistory history)
    {
        ILookup<int?, ItemHistory> items = history.Items.Where(item => item.EternalId != null).ToLookup(item => item.EternalId);

        return history.Eternals.ToDictionary(
            eternal => eternal.Slug,
            eternal => eternal.ToChangelog(history.Patches, items, history.Abilities),
            StringComparer.Ordinal);
    }

    /// <summary>Each item's changelog, by slug: what each patch changed about the item and its abilities.</summary>
    public static Dictionary<string, List<ChangelogPatch>> ToItemChangelogs(this GameHistory history)
    {
        return history.Items.ToDictionary(item => item.Slug, item => item.ToChangelog(history.Patches, history.Abilities), StringComparer.Ordinal);
    }
}
