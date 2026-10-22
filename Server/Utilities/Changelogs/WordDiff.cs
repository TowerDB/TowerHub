using Tower.Server.Enums;
using Tower.Server.Models.Responses;

namespace Tower.Server.Utilities.Changelogs;

/// <summary>Compares two texts a word at a time.</summary>
public static class WordDiff
{
    private sealed record Word(string Text, ChangeKind? Kind);

    /// <summary>
    /// Both texts' words in reading order, each marked as added, removed or in both, with runs of the same mark merged.
    /// Where words were replaced, the removed ones come first. Words are rejoined with single spaces.
    /// </summary>
    public static List<TextRun> Compare(string? before, string? after)
    {
        string[] was = (before ?? "").Split((char[]?)null, StringSplitOptions.RemoveEmptyEntries);
        string[] now = (after ?? "").Split((char[]?)null, StringSplitOptions.RemoveEmptyEntries);

        // How many words was[i..] and now[j..] have in common, in order: the longest common subsequence.
        int[,] common = new int[was.Length + 1, now.Length + 1];
        for (int i = was.Length - 1; i >= 0; i--)
        {
            for (int j = now.Length - 1; j >= 0; j--)
            {
                common[i, j] = was[i] == now[j] ? common[i + 1, j + 1] + 1 : Math.Max(common[i + 1, j], common[i, j + 1]);
            }
        }

        List<Word> words = [];
        int wasAt = 0;
        int nowAt = 0;
        while (wasAt < was.Length || nowAt < now.Length)
        {
            if (wasAt < was.Length && nowAt < now.Length && was[wasAt] == now[nowAt])
            {
                words.Add(new Word(now[nowAt], null));
                wasAt++;
                nowAt++;
            }
            else if (nowAt == now.Length || (wasAt < was.Length && common[wasAt + 1, nowAt] >= common[wasAt, nowAt + 1]))
            {
                words.Add(new Word(was[wasAt], ChangeKind.Removed));
                wasAt++;
            }
            else
            {
                words.Add(new Word(now[nowAt], ChangeKind.Added));
                nowAt++;
            }
        }

        List<TextRun> runs = [];
        for (int index = 0; index < words.Count; index++)
        {
            if (index > 0)
            {
                // A space between two added or two removed words joins them into one run.
                ChangeKind? previous = words[index - 1].Kind;
                Append(runs, " ", previous == words[index].Kind ? previous : null);
            }

            Append(runs, words[index].Text, words[index].Kind);
        }

        return runs;
    }

    private static void Append(List<TextRun> runs, string text, ChangeKind? kind)
    {
        if (runs.Count > 0 && runs[^1].Kind == kind)
        {
            runs[^1] = runs[^1] with { Text = runs[^1].Text + text };
        }
        else
        {
            runs.Add(new TextRun(text, kind));
        }
    }
}
