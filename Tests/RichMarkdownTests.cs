using Tower.Server.Utilities;

namespace Tower.Server.Tests;

// The client's markdown.test.js holds the same cases, as findRichMarkdown must agree with this.
public class RichMarkdownTests
{
    [TestCase("Stay near the shards.")]
    [TestCase("[Ravah](/eternals/ravah)")]
    [TestCase("[Jump](#items)")]
    [TestCase("[Ravah][ravah]\n\n[ravah]: /eternals/ravah")]
    [TestCase("**Stay** hidden.\n\n| Item | Slot |\n| --- | --- |\n| Ringblade | Weapon |")]
    [TestCase("Up 5 & down 6, or Q&A")]
    [TestCase("Awww. So close.")]
    [TestCase("Ask @Ravah about it")]
    [TestCase("[Ravah](eternals/ravah)")]
    [TestCase("[Tip]: Stay back. Then run.")]
    [TestCase("Stay.behind the wall, e.g. here")]
    public void IsIn_FindsNothing_InMarkdownThatStaysOnThisSite(string markdown)
    {
        Assert.That(RichMarkdown.IsIn(markdown), Is.False);
    }

    [TestCase("[x](https://example.com)")]
    [TestCase("[x](http://example.com)")]
    [TestCase("[x](HTTPS://example.com)")]
    [TestCase("[x](https:example.com)")]
    [TestCase("[x](https:/example.com)")]
    [TestCase("[x](mailto:hi@example.com)")]
    [TestCase("[x](<https://example.com>)")]
    [TestCase("[x](\nhttps://example.com\n)")]
    [TestCase("[x][y]\n\n[y]: https://example.com")]
    [TestCase("[y]\n\n> [y]: https://example.com")]
    [TestCase("<https://example.com>")]
    [TestCase("<hi@example.com>")]
    [TestCase("See https://example.com now")]
    [TestCase("See www.example.com now")]
    [TestCase("See WWW.example.com now")]
    [TestCase("See _www.example.com_ now")]
    [TestCase("Mail hi@example.com now")]
    [TestCase("[x](example.com)")]
    [TestCase("[x](EXAMPLE.COM)")]
    [TestCase("[x](example.com/news)")]
    [TestCase("[x](<example.com>)")]
    [TestCase("[x](\nexample.com\n)")]
    [TestCase("> [x](\n> example.com)")]
    [TestCase("[x][y]\n\n[y]: example.com")]
    [TestCase("[y]\n\n> [y]:\n> example.com")]
    public void IsIn_FindsALinkOffThisSite(string markdown)
    {
        Assert.That(RichMarkdown.IsIn(markdown), Is.True);
    }

    [TestCase(@"http\://example.com")]
    [TestCase(@"www\.example.com")]
    [TestCase(@"hi\@example.com")]
    [TestCase(@"[x](https\://example.com)")]
    [TestCase(@"\@item:ringblade")]
    [TestCase("http&#58;//example.com")]
    [TestCase("http&#x3a;//example.com")]
    [TestCase("http&colon;//example.com")]
    [TestCase("www&period;example.com")]
    [TestCase("hi&commat;example.com")]
    [TestCase("[x](h&#116;tps://example.com)")]
    [TestCase(@"[x](example\.com)")]
    [TestCase("[x](example&#46;com)")]
    [TestCase("&#64;item:ringblade")]
    public void IsIn_SeesThroughEscapesAndCharacterReferences(string markdown)
    {
        Assert.That(RichMarkdown.IsIn(markdown), Is.True);
    }

    [TestCase("![Shot](https://example.com/shot.png)")]
    [TestCase("![The map](/images/map.webp)")]
    [TestCase("![Map][map]\n\n[map]: /images/map.webp")]
    [TestCase("[![Map](/images/map.webp)](/eternals)")]
    public void IsIn_FindsAnImage_EvenOneOnThisSite(string markdown)
    {
        Assert.That(RichMarkdown.IsIn(markdown), Is.True);
    }

    [TestCase("Use @item:ringblade first.")]
    [TestCase("Try @build:ravah-tank")]
    [TestCase("**@item:ringblade**")]
    [TestCase("## @item:ringblade")]
    [TestCase("| Item |\n| --- |\n| @item:ringblade |")]
    public void IsIn_FindsAnEmbed(string markdown)
    {
        Assert.That(RichMarkdown.IsIn(markdown), Is.True);
    }

    [Test]
    public void IsIn_FindsTooMuchRatherThanTooLittle_SoCodeCounts()
    {
        Assert.That(RichMarkdown.IsIn("`https://example.com`"), Is.True);
    }
}
