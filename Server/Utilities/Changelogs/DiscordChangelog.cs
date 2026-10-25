using System.Text;
using Tower.Server.Enums;
using Tower.Server.Models.Responses;
using Tower.Server.Utilities.Cache;

namespace Tower.Server.Utilities.Changelogs;

/// <summary>Writes what a patch changed as Discord messages.</summary>
public static class DiscordChangelog
{
    /// <summary>
    /// The patch's changes as messages that fit Discord's limit, split between lines. Eternals' changelogs carry their items'
    /// too, so a subject found in both is listed once.
    /// </summary>
    public static List<string> Build(string version, IEnumerable<List<ChangelogPatch>> changelogs)
    {
        List<ChangelogSubject> subjects = changelogs
            .SelectMany(changelog => changelog.Where(patch => patch.Version == version))
            .SelectMany(patch => patch.Subjects)
            .DistinctBy(subject => (subject.Kind, subject.Slug))
            .OrderBy(subject => subject.Kind)
            .ThenBy(subject => subject.Name, StringComparer.Ordinal)
            .ToList();

        List<string> lines = [$"**Patch {version}** was imported."];
        if (subjects.Count == 0)
        {
            lines.Add("Nothing changed.");
        }

        foreach (ChangelogSubject subject in subjects)
        {
            lines.Add($"**{subject.Name}** ({subject.Kind}){(subject.IsNew ? " - new" : "")}");
            lines.AddRange(subject.Changes.Select(Describe));
        }

        return Split(lines);
    }

    private static string Describe(Change change)
    {
        string label = change.Name ?? change.Property.ToString();
        string ability = change.Ability is null ? "" : $" [{change.Ability}]";
        string values = string.Join("; ", change.Values.Select(DescribeValue).Where(value => value.Length > 0));
        return $"- {change.Kind} {label}{ability}{(values.Length > 0 ? $": {values}" : "")}";
    }

    private static string DescribeValue(ChangeValue value)
    {
        string level = value.Level is short number ? $"L{number} " : "";
        if (value.Runs is not null)
        {
            return $"{level}text changed";
        }

        return $"{level}{value.Before ?? "none"} -> {value.After ?? "none"}";
    }

    private static List<string> Split(List<string> lines)
    {
        List<string> messages = [];
        StringBuilder message = new();
        foreach (string line in lines.Select(line => line.Length > DiscordClient.MaxMessageLength ? line[..(DiscordClient.MaxMessageLength - 3)] + "..." : line))
        {
            if (message.Length > 0 && message.Length + line.Length + 1 > DiscordClient.MaxMessageLength)
            {
                messages.Add(message.ToString());
                message.Clear();
            }

            if (message.Length > 0)
            {
                message.Append('\n');
            }

            message.Append(line);
        }

        messages.Add(message.ToString());
        return messages;
    }
}
