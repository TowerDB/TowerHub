using System.Globalization;
using Tower.Server.Enums;
using Tower.Server.Models.Entities;
using Tower.Server.Models.Responses;
using Tower.Server.Utilities.Changelogs;

namespace Tower.Server.Tests;

public class ChangelogBuilderTests
{
    private static readonly Patch First = new() { Id = 1, Version = "1.0", ReleasedOn = new DateOnly(2026, 1, 1) };
    private static readonly Patch Second = new() { Id = 2, Version = "1.1", ReleasedOn = new DateOnly(2026, 2, 1) };
    private static readonly Patch Third = new() { Id = 3, Version = "1.2", ReleasedOn = new DateOnly(2026, 3, 1) };
    private static readonly List<Patch> Patches = [First, Second, Third];

    [Test]
    public void Build_LeavesOutTheFirstPatchOnRecord_AndPatchesThatChangedNothingAPlayerSees()
    {
        // The second version stands in for one that changed only an icon, which snapshots leave out.
        List<ChangelogPatch> changelog = ChangelogBuilder.Build(Patches, [EternalSubject(Ravah(Third) with { IsActive = false }, Ravah(First), Ravah(Second))]);

        Assert.That(changelog, Is.EqualTo(new[]
        {
            new ChangelogPatch("1.2", Third.ReleasedOn,
            [
                new ChangelogSubject(ChangelogSubjectKind.Eternal, "ravah", "Ravah", false,
                [
                    new Change(ChangeProperty.IsActive, ChangeKind.Changed, null, null, null, [new ChangeValue(null, "true", "false", null)]),
                ]),
            ]),
        }).UsingPropertiesComparer());
    }

    [Test]
    public void Build_MarksASubjectNew_OnlyInThePatchThatAddedIt()
    {
        List<ChangelogPatch> changelog = ChangelogBuilder.Build(Patches, [EternalSubject(Ravah(Second), Ravah(Third) with { Name = "Ravah the Bold", IsActive = false })]);

        Assert.That(changelog.Select(patch => (patch.Version, patch.Subjects.Single().Name, patch.Subjects.Single().IsNew, patch.Subjects.Single().Changes.Count)), Is.EqualTo(new[]
        {
            ("1.2", "Ravah the Bold", false, 1),
            ("1.1", "Ravah the Bold", true, 0),
        }));
    }

    [Test]
    public void Build_ComparesSetBonusesWordByWord()
    {
        List<ChangelogPatch> changelog = ChangelogBuilder.Build(Patches, [EternalSubject(Ravah(First), Ravah(Second) with { SetBonusDescription = "Ranged damage increased by 25%" })]);

        Assert.That(changelog.Single().Subjects.Single().Changes.Single().Values.Single().Runs, Is.EqualTo(new[]
        {
            new TextRun("Ranged damage increased by ", null),
            new TextRun("20%", ChangeKind.Removed),
            new TextRun(" ", null),
            new TextRun("25%", ChangeKind.Added),
        }));
    }

    [Test]
    public void Build_ShowsAStatChangedTheSameAtEveryLevelOnce_AndOtherwiseEachLevelThatChanged()
    {
        AbilitySnapshot before = Ability(First, "Unload", levels:
        [
            Level(1, ("Cooldown", 12m), ("Max Range", 10m)),
            Level(2, ("Cooldown", 12m), ("Max Range", 10m)),
            Level(3, ("Cooldown", 12m), ("Max Range", 10m), ("Stun Duration", 2m)),
        ]);
        AbilitySnapshot after = Ability(Second, "Unload", levels:
        [
            Level(1, ("Cooldown", 10m), ("Max Range", 8m), ("Stun Duration", 1m)),
            Level(2, ("Cooldown", 10m), ("Max Range", 8m), ("Stun Duration", 1m)),
            Level(3, ("Cooldown", 10m), ("Max Range", 10m), ("Stun Duration", 1m)),
        ]);

        List<ChangelogPatch> changelog = ChangelogBuilder.Build(Patches, [AbilitySubject(before, after)]);

        Assert.That(changelog.Single().Subjects.Single().Changes, Is.EqualTo(new[]
        {
            new Change(ChangeProperty.Stat, ChangeKind.Changed, null, "Cooldown", Unit.Seconds, [new ChangeValue(null, "12", "10", null)]),
            new Change(ChangeProperty.Stat, ChangeKind.Changed, null, "Max Range", Unit.Seconds,
            [
                new ChangeValue(1, "10", "8", null),
                new ChangeValue(2, "10", "8", null),
            ]),
            new Change(ChangeProperty.Stat, ChangeKind.Changed, null, "Stun Duration", Unit.Seconds,
            [
                new ChangeValue(1, null, "1", null),
                new ChangeValue(2, null, "1", null),
                new ChangeValue(3, "2", "1", null),
            ]),
        }).UsingPropertiesComparer());
    }

    [Test]
    public void Build_ListsMechanicsAddedRemovedAndUnlockedAtAnotherLevel()
    {
        AbilitySnapshot before = Ability(First, "Unload", mechanics: [("Exhaust", 1), ("Stun", 3)]);
        AbilitySnapshot after = Ability(Second, "Unload", mechanics: [("Stun", 1), ("Pass Through", 3)]);

        List<ChangelogPatch> changelog = ChangelogBuilder.Build(Patches, [AbilitySubject(before, after)]);

        Assert.That(changelog.Single().Subjects.Single().Changes, Is.EqualTo(new[]
        {
            new Change(ChangeProperty.Mechanic, ChangeKind.Removed, null, "Exhaust", null, [new ChangeValue(null, "1", null, null)]),
            new Change(ChangeProperty.Mechanic, ChangeKind.Added, null, "Pass Through", null, [new ChangeValue(null, null, "3", null)]),
            new Change(ChangeProperty.Mechanic, ChangeKind.Changed, null, "Stun", null, [new ChangeValue(null, "3", "1", null)]),
        }).UsingPropertiesComparer());
    }

    [Test]
    public void Build_KeepsAnUpgradesLevel_AndComparesItWordByWord()
    {
        AbilitySnapshot before = Ability(First, "Icebreaker", levels: [Level(1), Level(2), Level(3, upgrade: "Rooted for 1.5 seconds")]);
        AbilitySnapshot after = Ability(Second, "Icebreaker", levels: [Level(1), Level(2), Level(3, upgrade: "Rooted for 2 seconds")]);

        List<ChangelogPatch> changelog = ChangelogBuilder.Build(Patches, [AbilitySubject(before, after)]);

        Assert.That(changelog.Single().Subjects.Single().Changes, Is.EqualTo(new[]
        {
            new Change(ChangeProperty.UpgradeEffect, ChangeKind.Changed, null, null, null,
            [
                new ChangeValue(3, null, null,
                [
                    new TextRun("Rooted for ", null),
                    new TextRun("1.5", ChangeKind.Removed),
                    new TextRun(" ", null),
                    new TextRun("2", ChangeKind.Added),
                    new TextRun(" seconds", null),
                ]),
            ]),
        }).UsingPropertiesComparer());
    }

    [Test]
    public void Build_PutsAnItemsAbilitiesUnderTheItem_NamingThemWhenTheItemHasTwo()
    {
        Subject Weapon(params List<IVersionSnapshot>[] abilities)
        {
            return new Subject(ChangelogSubjectKind.Item, "ringblade", [Item(First, "Ringblade")], [.. abilities]);
        }

        List<IVersionSnapshot> takeFlight = [Ability(First, "Take Flight", damage: "30"), Ability(Second, "Take Flight", damage: "24")];
        List<IVersionSnapshot> slash = [Ability(First, "Slash")];

        List<ChangelogPatch> withOne = ChangelogBuilder.Build(Patches, [Weapon(takeFlight)]);
        List<ChangelogPatch> withTwo = ChangelogBuilder.Build(Patches, [Weapon(slash, takeFlight)]);

        using (Assert.EnterMultipleScope())
        {
            Assert.That(withOne.Single().Subjects.Single().Name, Is.EqualTo("Ringblade"));
            Assert.That(withOne.Single().Subjects.Single().Changes.Single(), Is.EqualTo(
                new Change(ChangeProperty.Damage, ChangeKind.Changed, null, null, null, [new ChangeValue(null, "30", "24", null)])).UsingPropertiesComparer());
            Assert.That(withTwo.Single().Subjects.Single().Changes.Single().Ability, Is.EqualTo("Take Flight"));
        }
    }

    [Test]
    public void Build_ListsAnAbilityAddedToAnItemAfterTheItem()
    {
        List<ChangelogPatch> changelog = ChangelogBuilder.Build(Patches,
        [
            new Subject(ChangelogSubjectKind.Item, "ringblade", [Item(First, "Ringblade")], [[Ability(First, "Slash")], [Ability(Third, "Take Flight")]]),
        ]);

        Assert.That(changelog.Single(), Is.EqualTo(new ChangelogPatch("1.2", Third.ReleasedOn,
        [
            new ChangelogSubject(ChangelogSubjectKind.Item, "ringblade", "Ringblade", false,
            [
                new Change(ChangeProperty.Ability, ChangeKind.Added, null, "Take Flight", null, []),
            ]),
        ])).UsingPropertiesComparer());
    }

    [Test]
    public void Build_ListsSubjectsInTheOrderGiven_WithinEachPatch()
    {
        List<ChangelogPatch> changelog = ChangelogBuilder.Build(Patches,
        [
            EternalSubject(Ravah(First), Ravah(Second) with { IsActive = false }),
            new Subject(ChangelogSubjectKind.Item, "ringblade", [Item(First, "Ringblade"), Item(Second, "Ringblade", isActive: false)], []),
        ]);

        Assert.That(changelog.Single().Subjects.Select(subject => subject.Kind), Is.EqualTo(new[] { ChangelogSubjectKind.Eternal, ChangelogSubjectKind.Item }));
    }

    [Test]
    public void Build_ReturnsNothing_ForASubjectWithNoVersions()
    {
        List<ChangelogPatch> changelog = ChangelogBuilder.Build(Patches, [new Subject(ChangelogSubjectKind.Ability, "vaton", [], [])]);

        Assert.That(changelog, Is.Empty);
    }

    [Test]
    public void Compare_MarksAWholeNewTextAsAdded()
    {
        Assert.That(WordDiff.Compare(null, "Charged Attack has Pass Through"), Is.EqualTo(new[] { new TextRun("Charged Attack has Pass Through", ChangeKind.Added) }));
    }

    [Test]
    public void Compare_PutsRemovedWordsBeforeTheWordsThatReplaceThem()
    {
        Assert.That(WordDiff.Compare("Damage to stunned or slowed enemies", "Damage to stunned, slowed, or tethered enemies"), Is.EqualTo(new[]
        {
            new TextRun("Damage to ", null),
            new TextRun("stunned", ChangeKind.Removed),
            new TextRun(" ", null),
            new TextRun("stunned, slowed,", ChangeKind.Added),
            new TextRun(" or ", null),
            new TextRun("slowed", ChangeKind.Removed),
            new TextRun(" ", null),
            new TextRun("tethered", ChangeKind.Added),
            new TextRun(" enemies", null),
        }));
    }

    private static EternalSnapshot Ravah(Patch patch)
    {
        return new EternalSnapshot(patch.Id, "Ravah", "Hunter's Mark", "Ranged damage increased by 20%", true);
    }

    private static ItemSnapshot Item(Patch patch, string name, bool isActive = true)
    {
        return new ItemSnapshot(patch.Id, name, null, null, 1, isActive);
    }

    private static AbilitySnapshot Ability(
        Patch patch,
        string name,
        List<(string Name, short UnlockedAtLevel)>? mechanics = null,
        List<AbilityLevelDetails>? levels = null,
        string? damage = null)
    {
        return new AbilitySnapshot(patch.Id, new AbilityDetails(
            name,
            "Does a thing.",
            (mechanics ?? []).Select(mechanic => new AbilityMechanicSummary(mechanic.Name, "A definition.", mechanic.UnlockedAtLevel)).ToList(),
            levels ?? [new AbilityLevelDetails(1, damage is null ? [] : [new AttackValue(1, 1, DamageKind.Direct, decimal.Parse(damage, CultureInfo.InvariantCulture))], null, [])]));
    }

    private static AbilityLevelDetails Level(short level, params (string Name, decimal Value)[] stats)
    {
        return new AbilityLevelDetails(level, [], null, stats.Select(stat => new AbilityStatValue(stat.Name, Unit.Seconds, stat.Value)).ToList());
    }

    private static AbilityLevelDetails Level(short level, string upgrade)
    {
        return new AbilityLevelDetails(level, [], upgrade, []);
    }

    private static Subject EternalSubject(params EternalSnapshot[] versions)
    {
        return new Subject(ChangelogSubjectKind.Eternal, "ravah", [.. versions], []);
    }

    private static Subject AbilitySubject(params AbilitySnapshot[] versions)
    {
        return new Subject(ChangelogSubjectKind.Ability, "ravah", [.. versions], []);
    }
}
