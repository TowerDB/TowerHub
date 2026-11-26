using System.Net;
using System.Net.Http.Json;
using System.Security.Claims;
using System.Text.Json;
using System.Text.Json.Serialization;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Options;
using Tower.Server.Enums;
using Tower.Server.Models.Entities;
using Tower.Server.Models.Requests;
using Tower.Server.Models.Responses;
using Tower.Server.Utilities;
using Tower.Server.Utilities.Auth;
using Tower.Server.Utilities.Cache;

namespace Tower.Server.Tests;

public class ClipsTests
{
    private const string SubmissionUrl = "/api/clips/submission";
    private const string QueueUrl = "/api/clips/queue";
    private const string PreviousStandingsUrl = "/api/clips/previous/standings";
    private const string FeaturedUrl = "/api/clips/featured";
    private const string YouTubeLink = "https://youtu.be/dQw4w9WgXcQ";
    private const string TwitchLink = "https://clips.twitch.tv/PolishedComfortableCaribouPanicBasket-LucY_E_1zpr_Mqcj";

    private static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web)
    {
        Converters = { new JsonStringEnumConverter(allowIntegerValues: false) },
    };

    private static readonly DateTimeOffset Morning = new(2026, 10, 1, 9, 0, 0, TimeSpan.Zero);

    private static readonly string[] BadTitles = ["", "   ", "ab", "  ab  ", new string('x', ClipRequest.MaxTitleLength + 1)];

    private TowerApiFactory _factory = null!;

    private DateOnly CurrentWeek => ClipWeek.Current(_factory.Clock.GetUtcNow());

    // Wednesday noon of next week, so no test runs across the end of a week.
    [OneTimeSetUp]
    public void CreateFactory()
    {
        _factory = new TowerApiFactory();
        DateTimeOffset now = _factory.Clock.GetUtcNow();
        DateTimeOffset wednesday = new(ClipWeek.Current(now).AddDays(9).ToDateTime(new TimeOnly(12, 0)), TimeSpan.Zero);
        _factory.Clock.Advance(wednesday - now);
    }

    [OneTimeTearDown]
    public async Task DisposeFactoryAsync()
    {
        await _factory.ResetAsync();
        _factory.Dispose();
    }

    // The API reads and writes through its own connection, so these tests commit their rows. Deleting a user deletes their
    // clips, ratings and reports.
    [TearDown]
    public async Task DeleteUsersAsync()
    {
        using IServiceScope scope = _factory.Services.CreateScope();
        TowerDbContext db = scope.ServiceProvider.GetRequiredService<TowerDbContext>();
        // TowerHub's own accounts come from the migrations, so they stay.
        await db.Users.Where(user => user.DiscordId > 2).ExecuteDeleteAsync();
        _factory.Services.GetRequiredService<ClipCache>().Invalidate();
    }

    [Test]
    public async Task Submit_SavesTheClipForThisWeek_UnderTheSubmittersName_WithItsTitleTrimmed()
    {
        User ravah = await AddUserAsync("Ravah", Role.Creator);
        using HttpClient client = CreateClient(ravah);

        using HttpResponseMessage response = await client.PutAsJsonAsync(SubmissionUrl, new { title = "  Locked In  ", link = YouTubeLink });
        ClipSummary? submission = await client.GetFromJsonAsync<ClipSummary>(SubmissionUrl, Json);
        Clip stored = (await ReadClipsAsync()).Single();

        using (Assert.EnterMultipleScope())
        {
            Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.NoContent));
            Assert.That(submission, Is.EqualTo(new ClipSummary(stored.Id, "Locked In", ClipPlatform.YouTube, "dQw4w9WgXcQ", ravah.Id, "Ravah", null)));
            Assert.That(stored.Week, Is.EqualTo(CurrentWeek));
        }
    }

    [Test]
    public async Task GetSubmission_Returns204_UntilTheUserSubmitsThisWeek()
    {
        User ravah = await AddUserAsync("Ravah");
        await AddClipAsync(ravah, weeksAgo: 1);
        using HttpClient client = CreateClient(ravah);

        using HttpResponseMessage response = await client.GetAsync(SubmissionUrl);

        Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.NoContent));
    }

    [Test]
    public async Task Submit_ReplacesTheUsersClipForThisWeek_AndFreesTheVideoItHad()
    {
        using HttpClient ravah = CreateClient(await AddUserAsync("Ravah"));
        using HttpClient vaton = CreateClient(await AddUserAsync("Vaton"));
        using HttpResponseMessage first = await ravah.PutAsJsonAsync(SubmissionUrl, new { title = "Locked In", link = YouTubeLink });
        ClipSummary? original = await ravah.GetFromJsonAsync<ClipSummary>(SubmissionUrl, Json);

        using HttpResponseMessage second = await ravah.PutAsJsonAsync(SubmissionUrl, new { title = "Triple Kill", link = TwitchLink });
        ClipSummary? replacement = await ravah.GetFromJsonAsync<ClipSummary>(SubmissionUrl, Json);
        using HttpResponseMessage other = await vaton.PutAsJsonAsync(SubmissionUrl, new { title = "Rickroll", link = YouTubeLink });

        using (Assert.EnterMultipleScope())
        {
            Assert.That(second.StatusCode, Is.EqualTo(HttpStatusCode.NoContent));
            Assert.That(replacement?.Id, Is.EqualTo(original?.Id));
            Assert.That((replacement?.Title, replacement?.Platform), Is.EqualTo(("Triple Kill", (ClipPlatform?)ClipPlatform.Twitch)));
            Assert.That(other.StatusCode, Is.EqualTo(HttpStatusCode.NoContent));
            Assert.That(await ReadClipsAsync(), Has.Count.EqualTo(2));
        }
    }

    [Test]
    public async Task Submit_KeepsTheClip_WhenTheSameVideoComesAgainWithANewTitle()
    {
        using HttpClient client = CreateClient(await AddUserAsync("Ravah"));
        using HttpResponseMessage first = await client.PutAsJsonAsync(SubmissionUrl, new { title = "Locked In", link = YouTubeLink });

        using HttpResponseMessage second = await client.PutAsJsonAsync(SubmissionUrl, new { title = "Locked In Again", link = "https://www.youtube.com/watch?v=dQw4w9WgXcQ" });
        ClipSummary? clip = await client.GetFromJsonAsync<ClipSummary>(SubmissionUrl, Json);

        using (Assert.EnterMultipleScope())
        {
            Assert.That(second.StatusCode, Is.EqualTo(HttpStatusCode.NoContent));
            Assert.That(clip?.Title, Is.EqualTo("Locked In Again"));
        }
    }

    [TestCase(false)]
    [TestCase(true)]
    public async Task Submit_Returns409_ForAVideoSubmittedBefore_ByAnyone_HoweverItsLinked(bool isOwn)
    {
        User ravah = await AddUserAsync("Ravah");
        await AddClipAsync(isOwn ? ravah : await AddUserAsync("Vaton"), weeksAgo: 2, ClipPlatform.YouTube, "dQw4w9WgXcQ");
        using HttpClient client = CreateClient(ravah);

        using HttpResponseMessage response = await client.PutAsJsonAsync(SubmissionUrl, new { title = "Locked In", link = "https://m.youtube.com/watch?v=dQw4w9WgXcQ&t=42s" });

        using (Assert.EnterMultipleScope())
        {
            Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.Conflict));
            Assert.That(await DetailOfAsync(response), Is.EqualTo("This clip has already been submitted."));
            Assert.That(await ReadClipsAsync(), Has.Count.EqualTo(1));
        }
    }

    [TestCaseSource(nameof(BadTitles))]
    public async Task Submit_Returns400_ForATitleOutsideThreeToOneHundredCharacters(string title)
    {
        using HttpClient client = CreateClient(await AddUserAsync("Ravah"));

        using HttpResponseMessage response = await client.PutAsJsonAsync(SubmissionUrl, new { title, link = YouTubeLink });

        using (Assert.EnterMultipleScope())
        {
            Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.BadRequest));
            Assert.That(await ReadClipsAsync(), Is.Empty);
        }
    }

    [TestCase("https://example.com/watch?v=dQw4w9WgXcQ")]
    [TestCase("https://www.twitch.tv/saeyonshanks")]
    [TestCase("not a link")]
    public async Task Submit_Returns400_ForALinkThatIsntAClip(string link)
    {
        using HttpClient client = CreateClient(await AddUserAsync("Ravah"));

        using HttpResponseMessage response = await client.PutAsJsonAsync(SubmissionUrl, new { title = "Locked In", link });

        using (Assert.EnterMultipleScope())
        {
            Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.BadRequest));
            Assert.That(await DetailOfAsync(response), Is.EqualTo(ClipRequest.LinkRule));
        }
    }

    [TestCase(null, false)]
    [TestCase("Ravah", true)]
    public async Task Submit_Returns404_WithoutAUsername_OrWhileBanned(string? username, bool isBanned)
    {
        using HttpClient client = CreateClient(await AddUserAsync(username, isBanned: isBanned));

        using HttpResponseMessage response = await client.PutAsJsonAsync(SubmissionUrl, new { title = "Locked In", link = YouTubeLink });

        using (Assert.EnterMultipleScope())
        {
            Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.NotFound));
            Assert.That(await ReadClipsAsync(), Is.Empty);
        }
    }

    [Test]
    public async Task Submit_Returns401_WhenNoOneIsSignedIn()
    {
        using HttpClient client = CreateClient();

        using HttpResponseMessage response = await client.PutAsJsonAsync(SubmissionUrl, new { title = "Locked In", link = YouTubeLink });

        Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.Unauthorized));
    }

    [Test]
    public async Task Delete_LetsAnAdminDeleteAClip_WhichGivesItsSubmitterTheWeekBack()
    {
        using HttpClient ravah = CreateClient(await AddUserAsync("Ravah"));
        using HttpClient admin = CreateClient(await AddUserAsync("Kasa", Role.Admin));
        using HttpResponseMessage submitted = await ravah.PutAsJsonAsync(SubmissionUrl, new { title = "Locked In", link = YouTubeLink });
        ClipSummary? clip = await ravah.GetFromJsonAsync<ClipSummary>(SubmissionUrl, Json);

        using HttpResponseMessage response = await admin.DeleteAsync($"/api/clips/{clip?.Id}");
        using HttpResponseMessage afterDelete = await ravah.GetAsync(SubmissionUrl);
        using HttpResponseMessage resubmitted = await ravah.PutAsJsonAsync(SubmissionUrl, new { title = "Triple Kill", link = TwitchLink });

        using (Assert.EnterMultipleScope())
        {
            Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.NoContent));
            Assert.That(afterDelete.StatusCode, Is.EqualTo(HttpStatusCode.NoContent));
            Assert.That(resubmitted.StatusCode, Is.EqualTo(HttpStatusCode.NoContent));
            Assert.That((await ReadClipsAsync()).Select(row => row.Title), Is.EqualTo(new[] { "Triple Kill" }));
        }
    }

    [TestCase(Role.User, false)]
    [TestCase(Role.Creator, false)]
    [TestCase(Role.Admin, true)]
    public async Task Delete_Returns404_ForAnyoneButAnAdminInGoodStanding_TheSubmitterIncluded(Role role, bool isBanned)
    {
        User submitter = await AddUserAsync("Ravah", role, isBanned);
        int clip = await AddClipAsync(submitter, weeksAgo: 1);
        using HttpClient client = CreateClient(submitter);

        using HttpResponseMessage response = await client.DeleteAsync($"/api/clips/{clip}");

        using (Assert.EnterMultipleScope())
        {
            Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.NotFound));
            Assert.That(await ReadClipsAsync(), Has.Count.EqualTo(1));
        }
    }

    [Test]
    public async Task Queue_HoldsEveryClipFromLastWeek_ForSomeoneSignedOut()
    {
        User ravah = await AddUserAsync("Ravah");
        int first = await AddClipAsync(ravah, weeksAgo: 1);
        int second = await AddClipAsync(await AddUserAsync("Edani"), weeksAgo: 1);
        await AddClipAsync(await AddUserAsync("Tarn"), weeksAgo: 0);
        using HttpClient client = CreateClient();

        ClipQueue? queue = await client.GetFromJsonAsync<ClipQueue>(QueueUrl, Json);

        using (Assert.EnterMultipleScope())
        {
            Assert.That(queue?.Queue.Select(clip => clip.Id), Is.EquivalentTo(new[] { first, second }));
            Assert.That(queue?.Queue.Single(clip => clip.Id == first).Submitter, Is.EqualTo("Ravah"));
            Assert.That(queue?.ClipCount, Is.EqualTo(2));
            Assert.That(queue?.EndsAt, Is.EqualTo(ClipWeek.EndOf(CurrentWeek)));
        }
    }

    [Test]
    public async Task PreviousStandings_RankTheClosedRound_MostLikedFirst_DislikesCountingForNothing_AndTiesToTheEarliest()
    {
        User[] voters = [await AddUserAsync("Vaton"), await AddUserAsync("Kasa"), await AddUserAsync("Mira")];
        int tiedEarlier = await AddClipAsync(await AddUserAsync("Ravah"), weeksAgo: 2);
        int mostLiked = await AddClipAsync(await AddUserAsync("Edani"), weeksAgo: 2);
        int tiedLater = await AddClipAsync(await AddUserAsync("Sol"), weeksAgo: 2);
        await AddClipAsync(await AddUserAsync("Tarn"), weeksAgo: 1);
        await AddClipAsync(await AddUserAsync("Ivo"), weeksAgo: 3);
        await AddRatingAsync(tiedEarlier, voters[0], isLiked: true);
        await AddRatingAsync(tiedEarlier, voters[1], isLiked: false);
        await AddRatingAsync(tiedEarlier, voters[2], isLiked: false);
        await AddRatingAsync(mostLiked, voters[0], isLiked: true);
        await AddRatingAsync(mostLiked, voters[1], isLiked: true);
        await AddRatingAsync(tiedLater, voters[0], isLiked: true);
        using HttpClient client = CreateClient();

        List<ClipStanding>? standings = await client.GetFromJsonAsync<List<ClipStanding>>(PreviousStandingsUrl, Json);

        using (Assert.EnterMultipleScope())
        {
            Assert.That(standings?.Select(standing => (standing.Id, standing.Likes)), Is.EqualTo(new[] { (mostLiked, 2), (tiedEarlier, 1), (tiedLater, 1) }));
            Assert.That(standings?[1].Submitter, Is.EqualTo("Ravah"));
        }
    }

    // A rating added behind the API's back shows only once the cache is dropped, which deleting any clip does.
    [Test]
    public async Task PreviousStandings_AreHeldUntilAClipIsDeleted()
    {
        int liked = await AddClipAsync(await AddUserAsync("Ravah"), weeksAgo: 2);
        int deleted = await AddClipAsync(await AddUserAsync("Edani"), weeksAgo: 2);
        await AddRatingAsync(liked, await AddUserAsync("Vaton"), isLiked: true);
        using HttpClient client = CreateClient();
        using HttpClient admin = CreateClient(await AddUserAsync("Kasa", Role.Admin));

        List<ClipStanding>? first = await client.GetFromJsonAsync<List<ClipStanding>>(PreviousStandingsUrl, Json);
        await AddRatingAsync(liked, await AddUserAsync("Mira"), isLiked: true);
        List<ClipStanding>? cached = await client.GetFromJsonAsync<List<ClipStanding>>(PreviousStandingsUrl, Json);
        using HttpResponseMessage response = await admin.DeleteAsync($"/api/clips/{deleted}");
        List<ClipStanding>? afterDelete = await client.GetFromJsonAsync<List<ClipStanding>>(PreviousStandingsUrl, Json);

        using (Assert.EnterMultipleScope())
        {
            Assert.That(first?.Select(standing => standing.Likes), Is.EqualTo(new[] { 1, 0 }));
            Assert.That(cached?.Select(standing => standing.Likes), Is.EqualTo(new[] { 1, 0 }));
            Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.NoContent));
            Assert.That(afterDelete?.Select(standing => (standing.Id, standing.Likes)), Is.EqualTo(new[] { (liked, 2) }));
        }
    }

    [Test]
    public async Task Queue_HoldsOnlyWhatTheUserHasntRatedOrReported_LeavingOutTheirOwn()
    {
        User ravah = await AddUserAsync("Ravah");
        await AddClipAsync(ravah, weeksAgo: 1);
        int rated = await AddClipAsync(await AddUserAsync("Vaton"), weeksAgo: 1);
        int reported = await AddClipAsync(await AddUserAsync("Kasa"), weeksAgo: 1);
        int unrated = await AddClipAsync(await AddUserAsync("Mira"), weeksAgo: 1);
        using HttpClient client = CreateClient(ravah);
        using HttpResponseMessage rating = await client.PostAsJsonAsync($"/api/clips/{rated}/rating", new { isLiked = false });
        using HttpResponseMessage report = await client.PostAsync($"/api/reports/clips/{reported}", null);

        ClipQueue? queue = await client.GetFromJsonAsync<ClipQueue>(QueueUrl, Json);

        using (Assert.EnterMultipleScope())
        {
            Assert.That((rating.StatusCode, report.StatusCode), Is.EqualTo((HttpStatusCode.NoContent, HttpStatusCode.NoContent)));
            Assert.That(queue?.Queue.Select(clip => clip.Id), Is.EqualTo(new[] { unrated }));
            Assert.That(queue?.ClipCount, Is.EqualTo(4));
        }
    }

    [TestCase(true)]
    [TestCase(false)]
    public async Task Rate_RecordsALikeOrADislike_WhichIsFinal(bool isLiked)
    {
        int clip = await AddClipAsync(await AddUserAsync("Ravah"), weeksAgo: 1);
        using HttpClient client = CreateClient(await AddUserAsync("Vaton"));

        using HttpResponseMessage first = await client.PostAsJsonAsync($"/api/clips/{clip}/rating", new { isLiked });
        using HttpResponseMessage second = await client.PostAsJsonAsync($"/api/clips/{clip}/rating", new { isLiked = !isLiked });
        List<ClipRating> stored = await ReadRatingsAsync();

        using (Assert.EnterMultipleScope())
        {
            Assert.That(first.StatusCode, Is.EqualTo(HttpStatusCode.NoContent));
            Assert.That(second.StatusCode, Is.EqualTo(HttpStatusCode.Conflict));
            Assert.That(stored.Select(rating => rating.IsLiked), Is.EqualTo(new[] { isLiked }));
            Assert.That(stored[0].RatedAt, Is.EqualTo(_factory.Clock.GetUtcNow()).Within(TimeSpan.FromMinutes(1)));
        }
    }

    [Test]
    public async Task Rate_LetsAUserWithNoUsernameRate()
    {
        int clip = await AddClipAsync(await AddUserAsync("Ravah"), weeksAgo: 1);
        using HttpClient client = CreateClient(await AddUserAsync(null));

        using HttpResponseMessage response = await client.PostAsJsonAsync($"/api/clips/{clip}/rating", new { isLiked = true });

        Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.NoContent));
    }

    [TestCase(0)]
    [TestCase(2)]
    public async Task Rate_Returns404_ForAClipOutsideThisWeeksRound(int weeksAgo)
    {
        int clip = await AddClipAsync(await AddUserAsync("Ravah"), weeksAgo);
        using HttpClient client = CreateClient(await AddUserAsync("Vaton"));

        using HttpResponseMessage response = await client.PostAsJsonAsync($"/api/clips/{clip}/rating", new { isLiked = true });

        using (Assert.EnterMultipleScope())
        {
            Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.NotFound));
            Assert.That(await ReadRatingsAsync(), Is.Empty);
        }
    }

    [TestCase(true, false)]
    [TestCase(false, true)]
    public async Task Rate_Returns404_ForTheSubmittersOwnClip_OrWhileBanned(bool isOwn, bool isBanned)
    {
        User submitter = await AddUserAsync("Ravah");
        int clip = await AddClipAsync(submitter, weeksAgo: 1);
        using HttpClient client = CreateClient(isOwn ? submitter : await AddUserAsync("Vaton", isBanned: isBanned));

        using HttpResponseMessage response = await client.PostAsJsonAsync($"/api/clips/{clip}/rating", new { isLiked = true });

        using (Assert.EnterMultipleScope())
        {
            Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.NotFound));
            Assert.That(await ReadRatingsAsync(), Is.Empty);
        }
    }

    [Test]
    public async Task Rate_Returns400_WhenTheRatingIsMissing()
    {
        int clip = await AddClipAsync(await AddUserAsync("Ravah"), weeksAgo: 1);
        using HttpClient client = CreateClient(await AddUserAsync("Vaton"));

        using HttpResponseMessage response = await client.PostAsJsonAsync($"/api/clips/{clip}/rating", new { });

        Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.BadRequest));
    }

    [Test]
    public async Task Rate_Returns401_WhenNoOneIsSignedIn()
    {
        int clip = await AddClipAsync(await AddUserAsync("Ravah"), weeksAgo: 1);
        using HttpClient client = CreateClient();

        using HttpResponseMessage response = await client.PostAsJsonAsync($"/api/clips/{clip}/rating", new { isLiked = true });

        Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.Unauthorized));
    }

    [Test]
    public async Task Featured_IsTheMostLikedClipOfTheRoundThatClosed_DislikesCountingForNothing()
    {
        User[] voters = [await AddUserAsync("Vaton"), await AddUserAsync("Kasa"), await AddUserAsync("Mira"), await AddUserAsync("Sol")];
        int fewerLikes = await AddClipAsync(await AddUserAsync("Ravah"), weeksAgo: 2);
        int winner = await AddClipAsync(await AddUserAsync("Edani"), weeksAgo: 2);
        int stillVoting = await AddClipAsync(await AddUserAsync("Tarn"), weeksAgo: 1);
        await AddRatingAsync(fewerLikes, voters[0], isLiked: true);
        await AddRatingAsync(winner, voters[0], isLiked: true);
        await AddRatingAsync(winner, voters[1], isLiked: true);
        await AddRatingAsync(winner, voters[2], isLiked: false);
        await AddRatingAsync(winner, voters[3], isLiked: false);
        foreach (User voter in voters)
        {
            await AddRatingAsync(stillVoting, voter, isLiked: true);
        }

        using HttpClient client = CreateClient();

        ClipSummary? featured = await client.GetFromJsonAsync<ClipSummary>(FeaturedUrl, Json);

        Assert.That((featured?.Id, featured?.Submitter), Is.EqualTo(((int?)winner, "Edani")));
    }

    [Test]
    public async Task Featured_GoesToTheEarliestSubmitted_AmongThoseTied()
    {
        User voter = await AddUserAsync("Vaton");
        int earlier = await AddClipAsync(await AddUserAsync("Ravah"), weeksAgo: 2);
        int later = await AddClipAsync(await AddUserAsync("Edani"), weeksAgo: 2);
        await AddRatingAsync(later, voter, isLiked: true);
        await AddRatingAsync(earlier, voter, isLiked: true);
        using HttpClient client = CreateClient();

        ClipSummary? featured = await client.GetFromJsonAsync<ClipSummary>(FeaturedUrl, Json);

        Assert.That(featured?.Id, Is.EqualTo(earlier));
    }

    [Test]
    public async Task Featured_Returns204_WhenNoClipInTheRoundGotALike()
    {
        int clip = await AddClipAsync(await AddUserAsync("Ravah"), weeksAgo: 2);
        await AddRatingAsync(clip, await AddUserAsync("Vaton"), isLiked: false);
        using HttpClient client = CreateClient();

        using HttpResponseMessage response = await client.GetAsync(FeaturedUrl);

        Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.NoContent));
    }

    [Test]
    public async Task AClip_IsVotedOnTheWeekAfterItsSubmitted_AndFeaturedTheWeekAfterThat()
    {
        using HttpClient ravah = CreateClient(await AddUserAsync("Ravah"));
        using HttpClient vaton = CreateClient(await AddUserAsync("Vaton"));
        using HttpClient kasa = CreateClient(await AddUserAsync("Kasa"));
        using HttpResponseMessage submitted = await ravah.PutAsJsonAsync(SubmissionUrl, new { title = "Locked In", link = YouTubeLink });
        ClipSummary? clip = await ravah.GetFromJsonAsync<ClipSummary>(SubmissionUrl, Json);
        ClipQueue? submittingWeek = await vaton.GetFromJsonAsync<ClipQueue>(QueueUrl, Json);

        _factory.Clock.Advance(TimeSpan.FromDays(7));
        ClipQueue? votingWeek = await vaton.GetFromJsonAsync<ClipQueue>(QueueUrl, Json);
        using HttpResponseMessage rating = await vaton.PostAsJsonAsync($"/api/clips/{clip?.Id}/rating", new { isLiked = true });
        using HttpResponseMessage featuredWhileVoting = await vaton.GetAsync(FeaturedUrl);

        _factory.Clock.Advance(TimeSpan.FromDays(7));
        ClipSummary? featured = await vaton.GetFromJsonAsync<ClipSummary>(FeaturedUrl, Json);
        using HttpResponseMessage lateRating = await kasa.PostAsJsonAsync($"/api/clips/{clip?.Id}/rating", new { isLiked = true });

        using (Assert.EnterMultipleScope())
        {
            Assert.That(submittingWeek?.ClipCount, Is.Zero);
            Assert.That(votingWeek?.Queue.Select(queued => queued.Id), Is.EqualTo(new[] { clip?.Id }));
            Assert.That(rating.StatusCode, Is.EqualTo(HttpStatusCode.NoContent));
            Assert.That(featuredWhileVoting.StatusCode, Is.EqualTo(HttpStatusCode.NoContent));
            Assert.That(featured, Is.EqualTo(clip));
            Assert.That(lateRating.StatusCode, Is.EqualTo(HttpStatusCode.NotFound));
        }
    }

    [Test]
    public async Task Featured_AwardsTheWinnerBadge_ToLastWeeksWinnerAlone()
    {
        User voter = await AddUserAsync("Vaton");
        User winner = await AddUserAsync("Ravah");
        await AddRatingAsync(await AddClipAsync(winner, weeksAgo: 2), voter, isLiked: true);
        await AddClipAsync(await AddUserAsync("Kasa"), weeksAgo: 2);
        await AddRatingAsync(await AddClipAsync(await AddUserAsync("Nyx"), weeksAgo: 1), voter, isLiked: true);
        using HttpClient client = CreateClient();

        using HttpResponseMessage response = await client.GetAsync(FeaturedUrl);

        Assert.That(await ReadWinnersAsync(), Is.EqualTo(new[] { winner.Id }));
    }

    [Test]
    public async Task Featured_LeavesAWinnerWhoHasTheBadgeWithOne()
    {
        User voter = await AddUserAsync("Vaton");
        User winner = await AddUserAsync("Ravah");
        await AddRatingAsync(await AddClipAsync(winner, weeksAgo: 2), voter, isLiked: true);
        await AddRatingAsync(await AddClipAsync(winner, weeksAgo: 1), voter, isLiked: true);
        using HttpClient client = CreateClient();
        using HttpResponseMessage first = await client.GetAsync(FeaturedUrl);

        _factory.Clock.Advance(TimeSpan.FromDays(7));
        try
        {
            using HttpResponseMessage second = await client.GetAsync(FeaturedUrl);

            using (Assert.EnterMultipleScope())
            {
                Assert.That(second.StatusCode, Is.EqualTo(HttpStatusCode.OK));
                Assert.That(await ReadWinnersAsync(), Is.EqualTo(new[] { winner.Id }));
            }
        }
        finally
        {
            _factory.Clock.Advance(TimeSpan.FromDays(-7));
        }
    }

    [Test]
    public async Task Featured_AwardsNoBadge_WhenNoClipInTheRoundGotALike()
    {
        int clip = await AddClipAsync(await AddUserAsync("Ravah"), weeksAgo: 2);
        await AddRatingAsync(clip, await AddUserAsync("Vaton"), isLiked: false);
        using HttpClient client = CreateClient();

        using HttpResponseMessage response = await client.GetAsync(FeaturedUrl);

        Assert.That(await ReadWinnersAsync(), Is.Empty);
    }

    private async Task<List<int>> ReadWinnersAsync()
    {
        using IServiceScope scope = _factory.Services.CreateScope();
        TowerDbContext db = scope.ServiceProvider.GetRequiredService<TowerDbContext>();
        return await db.UserBadges.AsNoTracking().Where(earned => earned.BadgeId == 4).Select(earned => earned.UserId).ToListAsync();
    }

    private static async Task<string?> DetailOfAsync(HttpResponseMessage response)
    {
        JsonElement problem = await response.Content.ReadFromJsonAsync<JsonElement>();
        return problem.GetProperty("detail").GetString();
    }

    private async Task<List<Clip>> ReadClipsAsync()
    {
        using IServiceScope scope = _factory.Services.CreateScope();
        TowerDbContext db = scope.ServiceProvider.GetRequiredService<TowerDbContext>();
        return await db.Clips.AsNoTracking().OrderBy(clip => clip.Id).ToListAsync();
    }

    private async Task<List<ClipRating>> ReadRatingsAsync()
    {
        using IServiceScope scope = _factory.Services.CreateScope();
        TowerDbContext db = scope.ServiceProvider.GetRequiredService<TowerDbContext>();
        return await db.ClipRatings.AsNoTracking().ToListAsync();
    }

    private async Task<User> AddUserAsync(string? username, Role role = Role.User, bool isBanned = false)
    {
        using IServiceScope scope = _factory.Services.CreateScope();
        TowerDbContext db = scope.ServiceProvider.GetRequiredService<TowerDbContext>();
        User user = new User
        {
            DiscordId = 76561198000000000 + await db.Users.CountAsync() + 1,
            Username = username,
            UserRole = role,
            IsBanned = isBanned,
        };
        db.Users.Add(user);
        await db.SaveChangesAsync();
        return user;
    }

    // Saved straight to the database, in the week so many weeks before this one. Each gets a video of its own unless given one.
    private async Task<int> AddClipAsync(User submitter, int weeksAgo, ClipPlatform platform = ClipPlatform.Twitch, string? videoId = null)
    {
        using IServiceScope scope = _factory.Services.CreateScope();
        TowerDbContext db = scope.ServiceProvider.GetRequiredService<TowerDbContext>();
        Clip clip = new Clip
        {
            SubmitterId = submitter.Id,
            Title = "Locked In",
            Platform = platform,
            VideoId = videoId ?? Guid.NewGuid().ToString("N"),
            Week = CurrentWeek.AddDays(-7 * weeksAgo),
        };
        db.Clips.Add(clip);
        await db.SaveChangesAsync();
        return clip.Id;
    }

    private async Task AddRatingAsync(int clipId, User user, bool isLiked)
    {
        using IServiceScope scope = _factory.Services.CreateScope();
        TowerDbContext db = scope.ServiceProvider.GetRequiredService<TowerDbContext>();
        db.ClipRatings.Add(new ClipRating { ClipId = clipId, UserId = user.Id, IsLiked = isLiked, RatedAt = Morning });
        await db.SaveChangesAsync();
    }

    // Signed in as the user, with the cookie the app would set for them, or signed out.
    private HttpClient CreateClient(User? user = null)
    {
        HttpClient client = _factory.CreateClient(new WebApplicationFactoryClientOptions { AllowAutoRedirect = false, HandleCookies = false });
        if (user is not null)
        {
            CookieAuthenticationOptions options = _factory.Services.GetRequiredService<IOptionsMonitor<CookieAuthenticationOptions>>()
                .Get(CookieAuthenticationDefaults.AuthenticationScheme);
            ClaimsPrincipal principal = new UserSession(user.Id).ToPrincipal(CookieAuthenticationDefaults.AuthenticationScheme);
            AuthenticationTicket ticket = new AuthenticationTicket(principal, CookieAuthenticationDefaults.AuthenticationScheme);
            client.DefaultRequestHeaders.Add("Cookie", $"{options.Cookie.Name}={options.TicketDataFormat.Protect(ticket)}");
        }

        return client;
    }
}
