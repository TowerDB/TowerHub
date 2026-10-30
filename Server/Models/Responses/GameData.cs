using Tower.Server.Utilities.Changelogs;

namespace Tower.Server.Models.Responses;

/// <summary>The game as of the latest patch, as <see cref="Utilities.CacheCache"/> holds it in memory.</summary>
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
    /// <summary>Every glossary term, ordered by name.</summary>
    public IReadOnlyList<MechanicDetails> Mechanics { get; }
    /// <summary>Every item as of any patch, for builds.</summary>
    public GameTimeline Timeline { get; }

    /// <summary>The latest patch, or empty before any has been imported.</summary>
    public string Version { get; }

    public GameData(
        string version,
        List<EternalDetails> eternals,
        Dictionary<string, List<ChangelogPatch>> eternalChangelogs,
        List<ItemDetails> items,
        Dictionary<string, List<ChangelogPatch>> itemChangelogs,
        List<MechanicDetails> mechanics,
        GameTimeline timeline)
    {
        Version = version;
        Eternals = eternals;
        EternalChangelogsBySlug = eternalChangelogs;
        Items = items;
        ItemChangelogsBySlug = itemChangelogs;
        Mechanics = mechanics;
        Timeline = timeline;
    }

    /// <summary>The slugs of the eternals whose name starts with the text, ignoring case.</summary>
    public List<string> GetEternalSlugs(string namePrefix)
    {
        return Eternals
            .Where(eternal => eternal.Name.StartsWith(namePrefix, StringComparison.OrdinalIgnoreCase))
            .Select(eternal => eternal.Slug)
            .ToList();
    }
}
