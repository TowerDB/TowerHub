namespace Tower.Server.Models.Responses;

/// <summary>The game as of the latest patch, as <see cref="Utilities.Cache.GameDataCache"/> holds it in memory.</summary>
public class GameData
{
    /// <summary>Ordered by name.</summary>
    public IReadOnlyList<EternalDetails> Eternals { get; }
    /// <summary>Each eternal's changelog, newest patch first.</summary>
    public IReadOnlyDictionary<string, List<ChangelogPatch>> EternalChangelogsBySlug { get; }
    /// <summary>Every item in the game, ordered by slot then name.</summary>
    public IReadOnlyList<ItemDetails> Items { get; }
    /// <summary>Each item's changelog, newest patch first.</summary>
    public IReadOnlyDictionary<string, List<ChangelogPatch>> ItemChangelogsBySlug { get; }

    public GameData(
        List<EternalDetails> eternals,
        Dictionary<string, List<ChangelogPatch>> eternalChangelogs,
        List<ItemDetails> items,
        Dictionary<string, List<ChangelogPatch>> itemChangelogs)
    {
        Eternals = eternals;
        EternalChangelogsBySlug = eternalChangelogs;
        Items = items;
        ItemChangelogsBySlug = itemChangelogs;
    }
}
