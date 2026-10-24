namespace Tower.Server.Utilities;

public static class ReadingTime
{
    // The usual estimate for reading speed.
    private const double WordsPerMinute = 200;

    /// <summary>Whole minutes to read the text, never less than one.</summary>
    public static int Minutes(string text)
    {
        // No separators splits on whitespace.
        int words = text.Split((char[]?)null, StringSplitOptions.RemoveEmptyEntries).Length;
        return Math.Max(1, (int)Math.Round(words / WordsPerMinute, MidpointRounding.AwayFromZero));
    }
}
