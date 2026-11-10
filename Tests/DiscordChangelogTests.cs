using Tower.Server.Enums;
using Tower.Server.Models.Responses;
using Tower.Server.Utilities.Cache;
using Tower.Server.Utilities.Changelogs;

namespace Tower.Server.Tests;

public class DiscordChangelogTests
{
    private static List<ChangelogPatch> Changelog(string version, params ChangelogSubject[] subjects)
    {
        return [new ChangelogPatch(version, new DateOnly(2026, 1, 1), subjects.ToList())];
    }

    private static ChangelogSubject Sword(string name)
    {
        Change damage = new(ChangeProperty.Stat, ChangeKind.Changed, null, "Damage", null, [new ChangeValue(2, "10", "12", null)]);
        return new ChangelogSubject(ChangelogSubjectKind.Item, "sword", name, false, [damage]);
    }

    [Test]
    public void Build_ListsASubjectOnce_WhenSeveralChangelogsCarryIt()
    {
        List<string> messages = DiscordChangelog.Build("0.24.0", [Changelog("0.24.0", Sword("Sword")), Changelog("0.24.0", Sword("Sword"))]);

        Assert.That(messages, Is.EqualTo(new[] { "**Patch 0.24.0** was imported.\n**Sword** (Item)\n- Changed Damage: L2 10 -> 12" }));
    }

    [Test]
    public void Build_SaysNothingChanged_WhenThePatchChangedNothing()
    {
        List<string> messages = DiscordChangelog.Build("0.24.0", [Changelog("0.23.0", Sword("Sword"))]);

        Assert.That(messages, Is.EqualTo(new[] { "**Patch 0.24.0** was imported.\nNothing changed." }));
    }

    [Test]
    public void Build_SplitsBetweenLines_WhenTheChangesAreTooLongForOneMessage()
    {
        List<ChangelogSubject> subjects = Enumerable.Range(0, 200).Select(number => Sword($"Sword {number}") with { Slug = $"sword-{number}" }).ToList();

        List<string> messages = DiscordChangelog.Build("0.24.0", [Changelog("0.24.0", subjects.ToArray())]);

        using (Assert.EnterMultipleScope())
        {
            Assert.That(messages, Has.Count.GreaterThan(1));
            Assert.That(messages.Select(message => message.Length), Has.All.LessThanOrEqualTo(DiscordClient.MaxMessageLength));
        }
    }
}
