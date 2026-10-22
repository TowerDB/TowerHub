namespace Tower.Server.Utilities.Changelogs;

/// <summary>
/// One version of something with a history, such as an eternal as of a patch. Anything versioned gets a changelog by
/// having a snapshot that breaks it into facts.
/// </summary>
public interface IVersionSnapshot
{
    int PatchId { get; }

    /// <summary>What the changelog calls the subject. A rename is a change only if the facts include the name.</summary>
    string Name { get; }

    /// <summary>Every fact a player would notice change. Leaves out what they wouldn't, such as icon paths.</summary>
    List<Fact> ToFacts();
}
