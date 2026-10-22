namespace Tower.Server.Models.Responses;

/// <summary>The game as of the latest patch, as <see cref="Utilities.Cache.GameDataCache"/> holds it in memory.</summary>
public class GameData
{
    /// <summary>Ordered by name.</summary>
    public IReadOnlyList<EternalSummary> Eternals { get; }
    public IReadOnlyDictionary<string, EternalDetails> EternalsBySlug { get; }
    /// <summary>Each eternal's changelog, newest patch first.</summary>
    public IReadOnlyDictionary<string, List<ChangelogPatch>> EternalChangelogsBySlug { get; }
    /// <summary>Every item, in the game or not, ordered by slot then name.</summary>
    public IReadOnlyList<ItemDetails> Items { get; }
    /// <summary>The glossary, ordered by name.</summary>
    public IReadOnlyList<MechanicDetails> Mechanics { get; }

    public GameData(
        List<EternalDetails> eternals,
        Dictionary<string, List<ChangelogPatch>> eternalChangelogs,
        List<ItemDetails> items,
        List<MechanicDetails> mechanics)
    {
        Eternals = eternals.Select(eternal => new EternalSummary(eternal.Slug, eternal.Name, eternal.Title, eternal.IsActive)).ToList();
        EternalsBySlug = eternals.ToDictionary(eternal => eternal.Slug, StringComparer.Ordinal);
        EternalChangelogsBySlug = eternalChangelogs;
        Items = items;
        Mechanics = mechanics;
    }
}
