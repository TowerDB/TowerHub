using Tower.Server.Utilities;

namespace Tower.Server.Tests;

public class ShadowRealmTests
{
    [Test]
    public void Find_ReturnsTheWord_IgnoringCaseAndPunctuation()
    {
        string word = ShadowRealm.Words[0];

        Assert.That(ShadowRealm.Find($"You absolute {word.ToUpperInvariant()}!"), Is.EqualTo(word));
    }

    [Test]
    public void Find_SearchesEveryText_AndSkipsNulls()
    {
        string word = ShadowRealm.Words[0];

        Assert.That(ShadowRealm.Find(null, "Fine title", $"Body with {word} in it"), Is.EqualTo(word));
    }

    [Test]
    public void Find_ReturnsNull_WhenAListedWordEndsAnotherWord()
    {
        Assert.That(ShadowRealm.Find("The sniggers and the Scunthorpe"), Is.Null);
    }

    [Test]
    public void Find_ReturnsNull_WhenTheWordIsPartOfAnotherWord()
    {
        string word = ShadowRealm.Words[0];

        Assert.That(ShadowRealm.Find($"a{word}b", $"{word}x is another word", "Nothing to see here"), Is.Null);
    }
}
