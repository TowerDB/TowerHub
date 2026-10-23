using Tower.Server.Utilities.Extensions;

namespace Tower.Server.Tests;

public class SteamMarkupTests
{
    [Test]
    public void ToMarkdown_MakesEachParagraphOne_SkippingEmptyOnes_AndKeepsLineBreaks()
    {
        string markdown = "[p]You can watch the stream! \nWe knew we had to.[/p][p][/p][p]See you in the Tower.[/p]".ToMarkdown();

        Assert.That(markdown, Is.EqualTo("You can watch the stream!\nWe knew we had to.\n\nSee you in the Tower."));
    }

    [Test]
    public void ToMarkdown_MovesSpacesOutOfBoldAndItalics_SoTheyStillClose()
    {
        string markdown = "[p][b]NOTE: [/b]Update your client.[i] Remaining on the old version\u00a0[/i]slows your queue.[/p]".ToMarkdown();

        Assert.That(markdown, Is.EqualTo("**NOTE:** Update your client. _Remaining on the old version_ slows your queue."));
    }

    [Test]
    public void ToMarkdown_KeepsItalicsStraightAfterBold_FromRunningIntoIt()
    {
        string markdown = "[p][b][i]Spires in Custom Games[/i][/b][i]: Play spires anytime.[/i][/p]".ToMarkdown();

        Assert.That(markdown, Is.EqualTo("**_Spires in Custom Games_**_: Play spires anytime._"));
    }

    [Test]
    public void ToMarkdown_JoinsNeighboursWithTheSameTag()
    {
        string markdown = "[p][b]Fire[/b][b]ball[/b] and [s]old[/s][s] text[/s][/p]".ToMarkdown();

        Assert.That(markdown, Is.EqualTo("**Fireball** and ~~old text~~"));
    }

    [Test]
    public void ToMarkdown_MakesHeadings_WithoutTheBoldSteamWrapsThemIn()
    {
        string markdown = "[h2][b]FAQ[/b][/h2][h3][b]Up First: Spires [/b][/h3][h3][/h3]".ToMarkdown();

        Assert.That(markdown, Is.EqualTo("## FAQ\n\n### Up First: Spires"));
    }

    [Test]
    public void ToMarkdown_LinksStraightToTheDestination_NotThroughSteamsLinkFilter()
    {
        string markdown = (
            "[p][url=\"https://steamcommunity.com/linkfilter/?u=https%3A%2F%2Fdiscord.com%2Finvite%2Farkheron%3Fa%3D1\"]Discord[/url] "
            + "[url]https://steamcommunity.com/linkfilter/?url=https%3A%2F%2Farkheron.com[/url] "
            + "[dynamiclink href=\"https://steamcommunity.com/linkfilter/?u=https%3A%2F%2Fwww.twitch.tv%2Fnethy\"][/dynamiclink][/p]").ToMarkdown();

        Assert.That(markdown, Is.EqualTo(
            "[Discord](https://discord.com/invite/arkheron?a=1) [https://arkheron.com](https://arkheron.com) "
            + "[https://www.twitch.tv/nethy](https://www.twitch.tv/nethy)"));
    }

    [Test]
    public void ToMarkdown_MakesLinks_FromEachWaySteamWritesThem()
    {
        string markdown = (
            "[p]Join our [url=\"https://discord.com/invite/arkheron\"]Discord[/url], "
            + "[url=https://arkheron.com/en_US/play/]sign up[/url] or read [url]https://arkheron.com[/url].[/p]"
            + "[p][b]Streams:[/b] [dynamiclink href=\"https://www.twitch.tv/nethy\"][/dynamiclink][/p]").ToMarkdown();

        Assert.That(markdown, Is.EqualTo(
            "Join our [Discord](https://discord.com/invite/arkheron), [sign up](https://arkheron.com/en_US/play/) or read [https://arkheron.com](https://arkheron.com).\n\n"
            + "**Streams:** [https://www.twitch.tv/nethy](https://www.twitch.tv/nethy)"));
    }

    [Test]
    public void ToMarkdown_DropsALinkWithNoText_AsSteamShowsNothing()
    {
        string markdown = "[p][b][url=\"https://www.youtube.com/live/91gTI8zu9o0\"]\n[/url][/b]We kicked off with a round up.[/p]".ToMarkdown();

        Assert.That(markdown, Is.EqualTo("We kicked off with a round up."));
    }

    [Test]
    public void ToMarkdown_MakesLists_NestedInsideTheirItems_WhetherOrNotItemsAreClosed()
    {
        string markdown = (
            "[olist][*][p][b]Download Arkheron[/b][/p][list][*][p]Check your email.[/p][/*][*][p]Search your library.[/p][/list][/*]"
            + "[*][p]Find your queue times.[/p][/olist]").ToMarkdown();

        Assert.That(markdown, Is.EqualTo("1. **Download Arkheron**\n   - Check your email.\n   - Search your library.\n2. Find your queue times."));
    }

    [Test]
    public void ToMarkdown_KeepsAnItemsLinesInsideIt()
    {
        string markdown = "[list][*][p]Europe - 7PM UTC\n8PM BST[/p][p]Thursdays only[/p][/*][/list]".ToMarkdown();

        Assert.That(markdown, Is.EqualTo("- Europe - 7PM UTC\n  8PM BST\n  Thursdays only"));
    }

    [Test]
    public void ToMarkdown_PointsImagesAtSteamsImageServer()
    {
        string markdown = "[p][img src=\"{STEAM_CLAN_IMAGE}/45783223/b193913425.png\"][/img][/p][p][img]https://example.com/art.jpg[/img][/p]".ToMarkdown();

        Assert.That(markdown, Is.EqualTo("![](https://clan.akamai.steamstatic.com/images/45783223/b193913425.png)\n\n![](https://example.com/art.jpg)"));
    }

    [Test]
    public void ToMarkdown_LinksToYouTubeVideos()
    {
        string markdown = "[p]Watch it:[/p][previewyoutube=\"ina5_5uF-nc;full\"][/previewyoutube]".ToMarkdown();

        Assert.That(markdown, Is.EqualTo("Watch it:\n\n[Watch on YouTube](https://www.youtube.com/watch?v=ina5_5uF-nc)"));
    }

    [Test]
    public void ToMarkdown_MakesTables_WithTheFirstRowAsTheHeader()
    {
        string markdown = (
            "[table equalcells=\"1\" colwidth=\",\"][tr][td][p][b]Match Classification[/b][/p][/td][td][p][b]AR Entry Cost[/b][/p][/td][/tr]"
            + "[tr][td][p]Favored | likely to win[/p][/td][td][p]-75 AR[/p][/td][/tr][tr][td][p]Underdog[/p][/td][/tr][/table]").ToMarkdown();

        Assert.That(markdown, Is.EqualTo(
            "| Match Classification | AR Entry Cost |\n| --- | --- |\n| Favored \\| likely to win | -75 AR |\n| Underdog |  |"));
    }

    [Test]
    public void ToMarkdown_MakesQuotesAndRules()
    {
        string markdown = "[quote][p][b]NOTE[/b]: Update your client.[/p][p]Thanks![/p][/quote][hr][/hr][p]Patch notes:[/p]".ToMarkdown();

        Assert.That(markdown, Is.EqualTo("> **NOTE**: Update your client.\n>\n> Thanks!\n\n---\n\nPatch notes:"));
    }

    [Test]
    public void ToMarkdown_KeepsBracketsThatArentTags_AsText()
    {
        string markdown = "[list][*][p][i][Passive][/i] Heals allies.[/p][/*][/list][h2][b]\\[Ongoing] Fan Art \\[b]Competition[/b][/h2]".ToMarkdown();

        Assert.That(markdown, Is.EqualTo("- _\\[Passive\\]_ Heals allies.\n\n## \\[Ongoing\\] Fan Art \\[b\\]Competition"));
    }

    [Test]
    public void ToMarkdown_EscapesTextThatMarkdownWouldReadAsMarkup()
    {
        string markdown = "[p]12AM - 4AM* UTC (*the next day) for snake_case <3[/p][p]# 1 rank\n- not a list\n2. not a list either[/p]".ToMarkdown();

        Assert.That(markdown, Is.EqualTo("12AM - 4AM\\* UTC (\\*the next day) for snake\\_case \\<3\n\n\\# 1 rank\n\\- not a list\n2\\. not a list either"));
    }

    [Test]
    public void ToSummary_TakesTheTextAReaderMeetsFirst_LeavingOutHeadingsAndMedia()
    {
        string summary = (
            "[h2][b]Crossplay Beta[/b][/h2][p][img src=\"{STEAM_CLAN_IMAGE}/1/art.png\"][/img][/p][p]It's live across [b]PC[/b] and console![/p]"
            + "[list][*][p]Europe: 5:00pm[/p][/*][/list][previewyoutube=\"ina5_5uF-nc;full\"][/previewyoutube]"
            ).ToSummary(300);

        Assert.That(summary, Is.EqualTo("It's live across PC and console! Europe: 5:00pm"));
    }

    [Test]
    public void ToSummary_CutsALongTextAtAWord_WithAnEllipsis()
    {
        string summary = "[p]We've deployed a hotfix for Patch 0.23.0, with these updates.[/p]".ToSummary(40);

        using (Assert.EnterMultipleScope())
        {
            Assert.That(summary, Is.EqualTo("We've deployed a hotfix for Patch…"));
            Assert.That(summary, Has.Length.LessThanOrEqualTo(40));
        }
    }
}
