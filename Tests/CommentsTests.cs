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
using Tower.Server.Accessors;
using Tower.Server.Enums;
using Tower.Server.Models.Entities;
using Tower.Server.Models.Responses;
using Tower.Server.Utilities;
using Tower.Server.Utilities.Cache;

namespace Tower.Server.Tests;

public class CommentsTests
{
    private static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web)
    {
        Converters = { new JsonStringEnumConverter(allowIntegerValues: false) },
    };

    private static readonly DateTimeOffset Morning = new(2026, 10, 1, 9, 0, 0, TimeSpan.Zero);

    private TowerApiFactory _factory = null!;

    // Builds need items with versions, so the game is seeded once and only the rows tests add are cleared between tests.
    [OneTimeSetUp]
    public async Task CreateFactoryAsync()
    {
        _factory = new TowerApiFactory();
        using IServiceScope scope = _factory.Services.CreateScope();
        TowerDbContext db = scope.ServiceProvider.GetRequiredService<TowerDbContext>();
        await db.Database.OpenConnectionAsync();
        await TestDatabase.SeedAsync(db);
    }

    [OneTimeTearDown]
    public async Task DisposeFactoryAsync()
    {
        await _factory.ResetAsync();
        _factory.Dispose();
    }

    // The API reads and writes through its own connection, so these tests commit their rows. Deleting a target deletes its comments.
    [TearDown]
    public async Task DeleteTargetsAndUsersAsync()
    {
        using IServiceScope scope = _factory.Services.CreateScope();
        TowerDbContext db = scope.ServiceProvider.GetRequiredService<TowerDbContext>();
        await db.Guides.ExecuteDeleteAsync();
        await db.Builds.ExecuteDeleteAsync();
        await db.NewsArticles.Where(article => article.SteamGid == null).ExecuteDeleteAsync();
        // TowerHub's own accounts come from the migrations, so they stay.
        await db.Users.Where(user => user.SteamId > 2).ExecuteDeleteAsync();
        _factory.Services.GetRequiredService<GuideCache>().Invalidate();
        _factory.Services.GetRequiredService<BuildCache>().Invalidate();
    }

    [TestCase(CommentTarget.News)]
    [TestCase(CommentTarget.Guides)]
    [TestCase(CommentTarget.Builds)]
    public async Task GetPage_ListsTheComments_NewestFirst_WithEachAuthorsName(CommentTarget target)
    {
        User author = await AddUserAsync("Ravah");
        int targetId = await AddTargetAsync(target, author);
        int first = await AddCommentAsync(target, targetId, author, "First", Morning);
        int third = await AddCommentAsync(target, targetId, author, "Third", Morning.AddHours(2));
        int second = await AddCommentAsync(target, targetId, author, "Second", Morning.AddHours(1));
        using HttpClient client = CreateClient();

        List<CommentDetails>? comments = await GetCommentsAsync(client, target, targetId);

        using (Assert.EnterMultipleScope())
        {
            Assert.That(comments!.Select(comment => comment.Id), Is.EqualTo(new[] { third, second, first }));
            Assert.That(comments!.Select(comment => comment.Author), Is.All.EqualTo("Ravah"));
            Assert.That(comments!.Select(comment => comment.Body), Is.EqualTo(new[] { "Third", "Second", "First" }));
        }
    }

    [Test]
    public async Task GetPage_OnlyListsTheTargetsOwnComments()
    {
        User author = await AddUserAsync("Ravah");
        int guide = await AddTargetAsync(CommentTarget.Guides, author);
        int otherGuide = await AddTargetAsync(CommentTarget.Guides, author);
        await AddCommentAsync(CommentTarget.Guides, guide, author, "Here", Morning);
        await AddCommentAsync(CommentTarget.Guides, otherGuide, author, "There", Morning);
        using HttpClient client = CreateClient();

        List<CommentDetails>? comments = await GetCommentsAsync(client, CommentTarget.Guides, guide);

        Assert.That(comments!.Select(comment => comment.Body), Is.EqualTo(new[] { "Here" }));
    }

    [TestCase(CommentTarget.News)]
    [TestCase(CommentTarget.Guides)]
    [TestCase(CommentTarget.Builds)]
    public async Task GetPage_Returns404_ForAnUnknownTarget(CommentTarget target)
    {
        using HttpClient client = CreateClient();

        using HttpResponseMessage response = await client.GetAsync(Url(target, 999999));

        Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.NotFound));
    }

    [Test]
    public async Task GetPage_Returns400_ForAnUnknownKindOfTarget()
    {
        using HttpClient client = CreateClient();

        using HttpResponseMessage response = await client.GetAsync("/api/comments/eternals/1");

        Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.BadRequest));
    }

    [Test]
    public async Task GetPage_SaysWhoCanEditAndDelete()
    {
        User author = await AddUserAsync("Ravah");
        User stranger = await AddUserAsync("Vaton");
        User admin = await AddUserAsync("Moderator", Role.Admin);
        int guide = await AddTargetAsync(CommentTarget.Guides, author);
        await AddCommentAsync(CommentTarget.Guides, guide, author, "Mine", Morning);
        using HttpClient authorClient = CreateClient(author);
        using HttpClient strangerClient = CreateClient(stranger);
        using HttpClient adminClient = CreateClient(admin);
        using HttpClient signedOutClient = CreateClient();

        CommentDetails byAuthor = (await GetCommentsAsync(authorClient, CommentTarget.Guides, guide))![0];
        CommentDetails byStranger = (await GetCommentsAsync(strangerClient, CommentTarget.Guides, guide))![0];
        CommentDetails byAdmin = (await GetCommentsAsync(adminClient, CommentTarget.Guides, guide))![0];
        CommentDetails bySignedOut = (await GetCommentsAsync(signedOutClient, CommentTarget.Guides, guide))![0];

        using (Assert.EnterMultipleScope())
        {
            Assert.That((byAuthor.CanEdit, byAuthor.CanDelete), Is.EqualTo((true, true)));
            Assert.That((byStranger.CanEdit, byStranger.CanDelete), Is.EqualTo((false, false)));
            // An admin moderates comments, but doesn't put words in someone's mouth.
            Assert.That((byAdmin.CanEdit, byAdmin.CanDelete), Is.EqualTo((false, true)));
            Assert.That((bySignedOut.CanEdit, bySignedOut.CanDelete), Is.EqualTo((false, false)));
        }
    }

    [Test]
    public async Task GetPage_ListsTenTopLevelCommentsAtATime_AndCountsAllOfThem()
    {
        User author = await AddUserAsync("Ravah");
        int guide = await AddTargetAsync(CommentTarget.Guides, author);
        List<int> ids = [];
        for (int index = 0; index < 23; index++)
        {
            ids.Add(await AddCommentAsync(CommentTarget.Guides, guide, author, $"Comment {index}", Morning.AddMinutes(index)));
        }

        await AddCommentAsync(CommentTarget.Guides, guide, author, "A reply", Morning.AddDays(1), ids[0]);
        List<int> newestFirst = Enumerable.Reverse(ids).ToList();
        using HttpClient client = CreateClient();

        CommentPage first = (await client.GetFromJsonAsync<CommentPage>(Url(CommentTarget.Guides, guide), Json))!;
        CommentPage third = (await client.GetFromJsonAsync<CommentPage>($"{Url(CommentTarget.Guides, guide)}?page=3", Json))!;
        CommentPage beyond = (await client.GetFromJsonAsync<CommentPage>($"{Url(CommentTarget.Guides, guide)}?page=4", Json))!;

        using (Assert.EnterMultipleScope())
        {
            Assert.That(first.Items.Select(thread => thread.Comment.Id), Is.EqualTo(newestFirst.Take(10)));
            Assert.That(third.Items.Select(thread => thread.Comment.Id), Is.EqualTo(newestFirst.Skip(20)));
            Assert.That(beyond.Items, Is.Empty);
            Assert.That((first.Total, first.Count), Is.EqualTo((23, 24)));
        }
    }

    [Test]
    public async Task GetPage_ShowsTheFirstFiveReplies_AndCountsTheRest()
    {
        User author = await AddUserAsync("Ravah");
        int guide = await AddTargetAsync(CommentTarget.Guides, author);
        int busy = await AddCommentAsync(CommentTarget.Guides, guide, author, "Busy", Morning);
        int quiet = await AddCommentAsync(CommentTarget.Guides, guide, author, "Quiet", Morning.AddMinutes(1));
        List<int> replies = [];
        for (int index = 0; index < 7; index++)
        {
            replies.Add(await AddCommentAsync(CommentTarget.Guides, guide, author, $"Reply {index}", Morning.AddHours(1 + index), busy));
        }

        using HttpClient client = CreateClient();

        CommentPage page = (await client.GetFromJsonAsync<CommentPage>(Url(CommentTarget.Guides, guide), Json))!;

        using (Assert.EnterMultipleScope())
        {
            Assert.That(page.Items.Select(thread => thread.Comment.Id), Is.EqualTo(new[] { quiet, busy }));
            Assert.That(page.Items[1].Replies.Select(reply => reply.Id), Is.EqualTo(replies.Take(5)));
            Assert.That(page.Items[1].ReplyCount, Is.EqualTo(7));
            Assert.That(page.Items[0].Replies, Is.Empty);
            Assert.That(page.Items[0].ReplyCount, Is.Zero);
        }
    }

    [Test]
    public async Task GetReplies_ReturnsTheNextFive()
    {
        User author = await AddUserAsync("Ravah");
        int guide = await AddTargetAsync(CommentTarget.Guides, author);
        int top = await AddCommentAsync(CommentTarget.Guides, guide, author, "Busy", Morning);
        List<int> replies = [];
        for (int index = 0; index < 12; index++)
        {
            replies.Add(await AddCommentAsync(CommentTarget.Guides, guide, author, $"Reply {index}", Morning.AddHours(1 + index), top));
        }

        using HttpClient client = CreateClient();

        List<CommentDetails> next = (await client.GetFromJsonAsync<List<CommentDetails>>($"{Url(CommentTarget.Guides, guide)}/{top}/replies?skip=5", Json))!;
        List<CommentDetails> last = (await client.GetFromJsonAsync<List<CommentDetails>>($"{Url(CommentTarget.Guides, guide)}/{top}/replies?skip=10", Json))!;

        using (Assert.EnterMultipleScope())
        {
            Assert.That(next.Select(reply => reply.Id), Is.EqualTo(replies.Skip(5).Take(5)));
            Assert.That(last.Select(reply => reply.Id), Is.EqualTo(replies.Skip(10)));
        }
    }

    [Test]
    public async Task GetReplies_Returns404_ForAReply_OrAnUnknownComment()
    {
        User author = await AddUserAsync("Ravah");
        int guide = await AddTargetAsync(CommentTarget.Guides, author);
        int top = await AddCommentAsync(CommentTarget.Guides, guide, author, "Question?", Morning);
        int reply = await AddCommentAsync(CommentTarget.Guides, guide, author, "Answer.", Morning.AddHours(1), top);
        using HttpClient client = CreateClient();

        using HttpResponseMessage ofReply = await client.GetAsync($"{Url(CommentTarget.Guides, guide)}/{reply}/replies");
        using HttpResponseMessage unknown = await client.GetAsync($"{Url(CommentTarget.Guides, guide)}/999999/replies");

        using (Assert.EnterMultipleScope())
        {
            Assert.That(ofReply.StatusCode, Is.EqualTo(HttpStatusCode.NotFound));
            Assert.That(unknown.StatusCode, Is.EqualTo(HttpStatusCode.NotFound));
        }
    }

    [TestCase(CommentTarget.News)]
    [TestCase(CommentTarget.Guides)]
    [TestCase(CommentTarget.Builds)]
    public async Task Create_PublishesTheComment_UnderTheUsersName(CommentTarget target)
    {
        User writer = await AddUserAsync("Ravah");
        int targetId = await AddTargetAsync(target, writer);
        using HttpClient client = CreateClient(await AddUserAsync("Vaton"));

        using HttpResponseMessage response = await client.PostAsJsonAsync(Url(target, targetId), new { body = "  Nice one.  " });
        CommentDetails? created = await response.Content.ReadFromJsonAsync<CommentDetails>(Json);
        List<CommentDetails>? read = await GetCommentsAsync(client, target, targetId);

        using (Assert.EnterMultipleScope())
        {
            Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.Created));
            Assert.That(created?.Body, Is.EqualTo("Nice one."));
            Assert.That(created?.Author, Is.EqualTo("Vaton"));
            Assert.That(created?.ParentId, Is.Null);
            Assert.That(created?.PublishedAt, Is.EqualTo(_factory.Clock.GetUtcNow()).Within(TimeSpan.FromMinutes(1)));
            Assert.That(created?.UpdatedAt, Is.Null);
            Assert.That(created?.CanEdit, Is.True);
            Assert.That(read, Is.EqualTo(new[] { created }));
        }
    }

    [Test]
    public async Task Create_Returns401_WhenNoOneIsSignedIn()
    {
        int guide = await AddTargetAsync(CommentTarget.Guides, await AddUserAsync("Ravah"));
        using HttpClient client = CreateClient();

        using HttpResponseMessage response = await client.PostAsJsonAsync(Url(CommentTarget.Guides, guide), new { body = "Hi" });

        Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.Unauthorized));
    }

    [Test]
    public async Task Create_Returns404_ForABannedUser()
    {
        int guide = await AddTargetAsync(CommentTarget.Guides, await AddUserAsync("Ravah"));
        using HttpClient client = CreateClient(await AddUserAsync("Vaton", isBanned: true));

        using HttpResponseMessage response = await client.PostAsJsonAsync(Url(CommentTarget.Guides, guide), new { body = "Hi" });

        Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.NotFound));
    }

    [Test]
    public async Task Create_Returns404_WithNoReason_UntilTheUserChoosesAUsername()
    {
        int guide = await AddTargetAsync(CommentTarget.Guides, await AddUserAsync("Ravah"));
        using HttpClient client = CreateClient(await AddUserAsync(null));

        using HttpResponseMessage response = await client.PostAsJsonAsync(Url(CommentTarget.Guides, guide), new { body = "Hi" });
        JsonElement problem = await response.Content.ReadFromJsonAsync<JsonElement>();

        using (Assert.EnterMultipleScope())
        {
            Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.NotFound));
            Assert.That(problem.TryGetProperty("detail", out _), Is.False);
        }
    }

    [Test]
    public async Task Create_Returns404_ForAnUnknownTarget()
    {
        using HttpClient client = CreateClient(await AddUserAsync("Ravah"));

        using HttpResponseMessage response = await client.PostAsJsonAsync(Url(CommentTarget.Guides, 999999), new { body = "Hi" });

        Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.NotFound));
    }

    [TestCase("")]
    [TestCase("   ")]
    [TestCase(null)]
    public async Task Create_Returns400_ForAMissingBody(string? body)
    {
        int guide = await AddTargetAsync(CommentTarget.Guides, await AddUserAsync("Ravah"));
        using HttpClient client = CreateClient(await AddUserAsync("Vaton"));

        using HttpResponseMessage response = await client.PostAsJsonAsync(Url(CommentTarget.Guides, guide), new { body });

        Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.BadRequest));
    }

    [TestCase(500, true)]
    [TestCase(501, false)]
    public async Task Create_CapsTheBodyAt500(int length, bool isCreated)
    {
        int guide = await AddTargetAsync(CommentTarget.Guides, await AddUserAsync("Ravah"));
        using HttpClient client = CreateClient(await AddUserAsync("Vaton"));

        using HttpResponseMessage response = await client.PostAsJsonAsync(Url(CommentTarget.Guides, guide), new { body = new string('c', length) });

        Assert.That(response.StatusCode, Is.EqualTo(isCreated ? HttpStatusCode.Created : HttpStatusCode.BadRequest));
    }

    [Test]
    public async Task Create_RepliesUnderTheParent()
    {
        User author = await AddUserAsync("Ravah");
        int guide = await AddTargetAsync(CommentTarget.Guides, author);
        int parent = await AddCommentAsync(CommentTarget.Guides, guide, author, "Question?", Morning);
        using HttpClient client = CreateClient(await AddUserAsync("Vaton"));

        using HttpResponseMessage response = await client.PostAsJsonAsync(Url(CommentTarget.Guides, guide), new { body = "Answer.", parentId = parent });
        CommentDetails? reply = await response.Content.ReadFromJsonAsync<CommentDetails>(Json);

        using (Assert.EnterMultipleScope())
        {
            Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.Created));
            Assert.That(reply?.ParentId, Is.EqualTo(parent));
        }
    }

    [Test]
    public async Task Create_PutsAReplyToAReply_UnderTheTopLevelComment()
    {
        User author = await AddUserAsync("Ravah");
        int guide = await AddTargetAsync(CommentTarget.Guides, author);
        int top = await AddCommentAsync(CommentTarget.Guides, guide, author, "Question?", Morning);
        int reply = await AddCommentAsync(CommentTarget.Guides, guide, author, "Answer.", Morning.AddHours(1), top);
        using HttpClient client = CreateClient(await AddUserAsync("Vaton"));

        using HttpResponseMessage response = await client.PostAsJsonAsync(Url(CommentTarget.Guides, guide), new { body = "Thanks!", parentId = reply });
        CommentDetails? created = await response.Content.ReadFromJsonAsync<CommentDetails>(Json);

        using (Assert.EnterMultipleScope())
        {
            Assert.That(created?.ParentId, Is.EqualTo(top));
            Assert.That(created?.ReplyToId, Is.EqualTo(reply));
            Assert.That(created?.ReplyToAuthor, Is.EqualTo("Ravah"));
        }
    }

    [Test]
    public async Task Create_SaysAReplyToATopLevelComment_AnswersItsAuthor()
    {
        User author = await AddUserAsync("Ravah");
        int guide = await AddTargetAsync(CommentTarget.Guides, author);
        int top = await AddCommentAsync(CommentTarget.Guides, guide, author, "Question?", Morning);
        using HttpClient client = CreateClient(await AddUserAsync("Vaton"));

        using HttpResponseMessage response = await client.PostAsJsonAsync(Url(CommentTarget.Guides, guide), new { body = "Answer.", parentId = top });
        CommentDetails? created = await response.Content.ReadFromJsonAsync<CommentDetails>(Json);

        using (Assert.EnterMultipleScope())
        {
            Assert.That(created?.ReplyToId, Is.EqualTo(top));
            Assert.That(created?.ReplyToAuthorId, Is.EqualTo(author.Id));
            Assert.That(created?.ReplyToAuthor, Is.EqualTo("Ravah"));
        }
    }

    [Test]
    public async Task GetPage_SaysWhoARepliesAnswers_IncludingInMoreReplies()
    {
        User author = await AddUserAsync("Ravah");
        User other = await AddUserAsync("Vaton");
        int guide = await AddTargetAsync(CommentTarget.Guides, author);
        int top = await AddCommentAsync(CommentTarget.Guides, guide, author, "Question?", Morning);
        int first = await AddCommentAsync(CommentTarget.Guides, guide, other, "Answer.", Morning.AddHours(1), top);
        for (int index = 0; index < 5; index++)
        {
            await AddCommentAsync(CommentTarget.Guides, guide, author, $"Filler {index}", Morning.AddHours(2 + index), top);
        }

        using HttpClient client = CreateClient(other);
        using HttpResponseMessage response = await client.PostAsJsonAsync(Url(CommentTarget.Guides, guide), new { body = "Thanks!", parentId = first });
        CommentDetails? created = await response.Content.ReadFromJsonAsync<CommentDetails>(Json);

        CommentPage page = (await client.GetFromJsonAsync<CommentPage>(Url(CommentTarget.Guides, guide), Json))!;
        List<CommentDetails> more = (await client.GetFromJsonAsync<List<CommentDetails>>($"{Url(CommentTarget.Guides, guide)}/{top}/replies?skip=5", Json))!;

        using (Assert.EnterMultipleScope())
        {
            Assert.That(page.Items[0].Comment.ReplyToId, Is.Null);
            Assert.That(page.Items[0].Replies[0].ReplyToAuthor, Is.EqualTo("Ravah"));
            Assert.That(more.Single(reply => reply.Id == created!.Id).ReplyToAuthor, Is.EqualTo("Vaton"));
        }
    }

    [Test]
    public async Task Delete_RemovesTheRepliesThatAnswerIt_AndTheOnesThatAnswerThose()
    {
        User author = await AddUserAsync("Ravah");
        int guide = await AddTargetAsync(CommentTarget.Guides, author);
        int top = await AddCommentAsync(CommentTarget.Guides, guide, author, "Question?", Morning);
        int before = await AddCommentAsync(CommentTarget.Guides, guide, author, "Before.", Morning.AddMinutes(30), top);
        int reply = await AddCommentAsync(CommentTarget.Guides, guide, author, "Answer.", Morning.AddHours(1), top);
        int thanks = await AddCommentAsync(CommentTarget.Guides, guide, author, "Thanks!", Morning.AddHours(2), top, reply);
        await AddCommentAsync(CommentTarget.Guides, guide, author, "Welcome!", Morning.AddHours(3), top, thanks);
        int unrelated = await AddCommentAsync(CommentTarget.Guides, guide, author, "Also.", Morning.AddHours(4), top);
        using HttpClient client = CreateClient(author);

        using HttpResponseMessage response = await client.DeleteAsync($"{Url(CommentTarget.Guides, guide)}/{reply}");
        CommentRemoval? removal = await response.Content.ReadFromJsonAsync<CommentRemoval>(Json);
        List<CommentDetails> comments = await GetCommentsAsync(client, CommentTarget.Guides, guide);

        using (Assert.EnterMultipleScope())
        {
            Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.OK));
            Assert.That(removal?.Removed, Is.EqualTo(3));
            Assert.That(comments.Select(comment => comment.Id), Is.EqualTo(new[] { top, before, unrelated }));
        }
    }

    [Test]
    public async Task Create_Returns400_ForAParentThatDoesntExist_OrIsOnAnotherTarget()
    {
        User author = await AddUserAsync("Ravah");
        int guide = await AddTargetAsync(CommentTarget.Guides, author);
        int otherGuide = await AddTargetAsync(CommentTarget.Guides, author);
        int elsewhere = await AddCommentAsync(CommentTarget.Guides, otherGuide, author, "Elsewhere", Morning);
        using HttpClient client = CreateClient(await AddUserAsync("Vaton"));

        using HttpResponseMessage missing = await client.PostAsJsonAsync(Url(CommentTarget.Guides, guide), new { body = "Hi", parentId = 999999 });
        using HttpResponseMessage crossed = await client.PostAsJsonAsync(Url(CommentTarget.Guides, guide), new { body = "Hi", parentId = elsewhere });

        using (Assert.EnterMultipleScope())
        {
            Assert.That(missing.StatusCode, Is.EqualTo(HttpStatusCode.BadRequest));
            Assert.That(crossed.StatusCode, Is.EqualTo(HttpStatusCode.BadRequest));
        }
    }

    [Test]
    public async Task Create_Returns400_ForAReplyToADeletedComment()
    {
        User author = await AddUserAsync("Ravah");
        int guide = await AddTargetAsync(CommentTarget.Guides, author);
        User other = await AddUserAsync("Vaton");
        int top = await AddCommentAsync(CommentTarget.Guides, guide, author, "Question?", Morning);
        int reply = await AddCommentAsync(CommentTarget.Guides, guide, author, "Answer.", Morning.AddHours(1), top);
        await AddCommentAsync(CommentTarget.Guides, guide, other, "Thanks!", Morning.AddHours(2), top, reply);
        using HttpClient authorClient = CreateClient(author);
        using HttpResponseMessage deleted = await authorClient.DeleteAsync($"{Url(CommentTarget.Guides, guide)}/{reply}");
        using HttpClient client = CreateClient(other);

        using HttpResponseMessage response = await client.PostAsJsonAsync(Url(CommentTarget.Guides, guide), new { body = "Hi", parentId = reply });

        using (Assert.EnterMultipleScope())
        {
            Assert.That(deleted.StatusCode, Is.EqualTo(HttpStatusCode.OK));
            Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.BadRequest));
        }
    }

    [Test]
    public async Task Update_ReplacesTheText_AndKeepsTheAuthorParentAndPublishDate()
    {
        User author = await AddUserAsync("Ravah");
        int guide = await AddTargetAsync(CommentTarget.Guides, author);
        int top = await AddCommentAsync(CommentTarget.Guides, guide, author, "Question?", Morning);
        int reply = await AddCommentAsync(CommentTarget.Guides, guide, author, "Answer.", Morning.AddHours(1), top);
        using HttpClient client = CreateClient(author);

        using HttpResponseMessage response = await client.PutAsJsonAsync($"{Url(CommentTarget.Guides, guide)}/{reply}", new { body = "  Better answer.  " });
        CommentDetails? updated = await response.Content.ReadFromJsonAsync<CommentDetails>(Json);

        using (Assert.EnterMultipleScope())
        {
            Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.OK));
            Assert.That(updated?.Body, Is.EqualTo("Better answer."));
            Assert.That(updated?.ParentId, Is.EqualTo(top));
            Assert.That(updated?.Author, Is.EqualTo("Ravah"));
            Assert.That(updated?.PublishedAt, Is.EqualTo(Morning.AddHours(1)));
            Assert.That(updated?.UpdatedAt, Is.EqualTo(_factory.Clock.GetUtcNow()).Within(TimeSpan.FromMinutes(1)));
        }
    }

    [Test]
    public async Task Update_Returns401_WhenNoOneIsSignedIn()
    {
        User author = await AddUserAsync("Ravah");
        int guide = await AddTargetAsync(CommentTarget.Guides, author);
        int comment = await AddCommentAsync(CommentTarget.Guides, guide, author, "Hi", Morning);
        using HttpClient client = CreateClient();

        using HttpResponseMessage response = await client.PutAsJsonAsync($"{Url(CommentTarget.Guides, guide)}/{comment}", new { body = "Bye" });

        Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.Unauthorized));
    }

    [TestCase(Role.User)]
    [TestCase(Role.Admin)]
    public async Task Update_Returns404_ForAnyoneButTheAuthor(Role role)
    {
        User author = await AddUserAsync("Ravah");
        int guide = await AddTargetAsync(CommentTarget.Guides, author);
        int comment = await AddCommentAsync(CommentTarget.Guides, guide, author, "Hi", Morning);
        using HttpClient client = CreateClient(await AddUserAsync("Vaton", role));

        using HttpResponseMessage response = await client.PutAsJsonAsync($"{Url(CommentTarget.Guides, guide)}/{comment}", new { body = "Bye" });

        Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.NotFound));
    }

    [Test]
    public async Task Update_Returns404_ForABannedAuthor()
    {
        User author = await AddUserAsync("Ravah", isBanned: true);
        int guide = await AddTargetAsync(CommentTarget.Guides, author);
        int comment = await AddCommentAsync(CommentTarget.Guides, guide, author, "Hi", Morning);
        using HttpClient client = CreateClient(author);

        using HttpResponseMessage response = await client.PutAsJsonAsync($"{Url(CommentTarget.Guides, guide)}/{comment}", new { body = "Bye" });

        Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.NotFound));
    }

    [Test]
    public async Task Update_Returns404_ForAnUnknownComment_OrOneOnAnotherTarget()
    {
        User author = await AddUserAsync("Ravah");
        int guide = await AddTargetAsync(CommentTarget.Guides, author);
        int otherGuide = await AddTargetAsync(CommentTarget.Guides, author);
        int elsewhere = await AddCommentAsync(CommentTarget.Guides, otherGuide, author, "Elsewhere", Morning);
        using HttpClient client = CreateClient(author);

        using HttpResponseMessage missing = await client.PutAsJsonAsync($"{Url(CommentTarget.Guides, guide)}/999999", new { body = "Bye" });
        using HttpResponseMessage crossed = await client.PutAsJsonAsync($"{Url(CommentTarget.Guides, guide)}/{elsewhere}", new { body = "Bye" });

        using (Assert.EnterMultipleScope())
        {
            Assert.That(missing.StatusCode, Is.EqualTo(HttpStatusCode.NotFound));
            Assert.That(crossed.StatusCode, Is.EqualTo(HttpStatusCode.NotFound));
        }
    }

    [Test]
    public async Task Update_Returns400_ForABodyThatIsTooLong()
    {
        User author = await AddUserAsync("Ravah");
        int guide = await AddTargetAsync(CommentTarget.Guides, author);
        int comment = await AddCommentAsync(CommentTarget.Guides, guide, author, "Hi", Morning);
        using HttpClient client = CreateClient(author);

        using HttpResponseMessage response = await client.PutAsJsonAsync($"{Url(CommentTarget.Guides, guide)}/{comment}", new { body = new string('c', 501) });

        Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.BadRequest));
    }

    [TestCase(Role.User)]
    [TestCase(Role.Admin)]
    public async Task Delete_RemovesACommentWithNoReplies_ForItsAuthorOrAnAdmin(Role role)
    {
        User author = await AddUserAsync("Ravah", role);
        User writer = await AddUserAsync("Vaton");
        int guide = await AddTargetAsync(CommentTarget.Guides, writer);
        int comment = await AddCommentAsync(CommentTarget.Guides, guide, role == Role.Admin ? writer : author, "Hi", Morning);
        using HttpClient client = CreateClient(author);

        using HttpResponseMessage response = await client.DeleteAsync($"{Url(CommentTarget.Guides, guide)}/{comment}");
        List<CommentDetails>? remaining = await GetCommentsAsync(client, CommentTarget.Guides, guide);

        using (Assert.EnterMultipleScope())
        {
            Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.OK));
            Assert.That(remaining, Is.Empty);
        }
    }

    [Test]
    public async Task Delete_RemovesATopLevelComment_WithAllItsReplies()
    {
        User author = await AddUserAsync("Ravah");
        int guide = await AddTargetAsync(CommentTarget.Guides, author);
        int top = await AddCommentAsync(CommentTarget.Guides, guide, author, "Secret question?", Morning);
        int other = await AddCommentAsync(CommentTarget.Guides, guide, author, "Another question?", Morning.AddMinutes(1));
        int reply = await AddCommentAsync(CommentTarget.Guides, guide, await AddUserAsync("Vaton"), "Answer.", Morning.AddHours(1), top);
        await AddCommentAsync(CommentTarget.Guides, guide, author, "Thanks!", Morning.AddHours(2), top, reply);
        using HttpClient client = CreateClient(author);

        using HttpResponseMessage response = await client.DeleteAsync($"{Url(CommentTarget.Guides, guide)}/{top}");
        List<CommentDetails> comments = await GetCommentsAsync(client, CommentTarget.Guides, guide);

        using (Assert.EnterMultipleScope())
        {
            Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.OK));
            Assert.That(comments.Select(comment => comment.Id), Is.EqualTo(new[] { other }));
        }
    }

    [Test]
    public async Task Delete_Returns404_ForACommentThatWasAlreadyDeleted()
    {
        User author = await AddUserAsync("Ravah");
        int guide = await AddTargetAsync(CommentTarget.Guides, author);
        int top = await AddCommentAsync(CommentTarget.Guides, guide, author, "Question?", Morning);
        await AddCommentAsync(CommentTarget.Guides, guide, author, "Answer.", Morning.AddHours(1), top);
        using HttpClient client = CreateClient(author);
        using HttpResponseMessage first = await client.DeleteAsync($"{Url(CommentTarget.Guides, guide)}/{top}");

        using HttpResponseMessage again = await client.DeleteAsync($"{Url(CommentTarget.Guides, guide)}/{top}");

        Assert.That(again.StatusCode, Is.EqualTo(HttpStatusCode.NotFound));
    }

    [Test]
    public async Task Delete_Returns401_WhenNoOneIsSignedIn()
    {
        User author = await AddUserAsync("Ravah");
        int guide = await AddTargetAsync(CommentTarget.Guides, author);
        int comment = await AddCommentAsync(CommentTarget.Guides, guide, author, "Hi", Morning);
        using HttpClient client = CreateClient();

        using HttpResponseMessage response = await client.DeleteAsync($"{Url(CommentTarget.Guides, guide)}/{comment}");

        Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.Unauthorized));
    }

    [Test]
    public async Task Delete_Returns404_ForAStranger_AndForABannedAuthor()
    {
        User author = await AddUserAsync("Ravah", isBanned: true);
        int guide = await AddTargetAsync(CommentTarget.Guides, author);
        int comment = await AddCommentAsync(CommentTarget.Guides, guide, author, "Hi", Morning);
        using HttpClient strangerClient = CreateClient(await AddUserAsync("Vaton"));
        using HttpClient bannedClient = CreateClient(author);

        using HttpResponseMessage byStranger = await strangerClient.DeleteAsync($"{Url(CommentTarget.Guides, guide)}/{comment}");
        using HttpResponseMessage byBanned = await bannedClient.DeleteAsync($"{Url(CommentTarget.Guides, guide)}/{comment}");

        using (Assert.EnterMultipleScope())
        {
            Assert.That(byStranger.StatusCode, Is.EqualTo(HttpStatusCode.NotFound));
            Assert.That(byBanned.StatusCode, Is.EqualTo(HttpStatusCode.NotFound));
        }
    }

    [Test]
    public async Task DeletingAGuide_DeletesItsComments_AndTheirReplies()
    {
        User author = await AddUserAsync("Ravah");
        int guide = await AddTargetAsync(CommentTarget.Guides, author);
        int top = await AddCommentAsync(CommentTarget.Guides, guide, author, "Question?", Morning);
        await AddCommentAsync(CommentTarget.Guides, guide, author, "Answer.", Morning.AddHours(1), top);
        using IServiceScope scope = _factory.Services.CreateScope();
        TowerDbContext db = scope.ServiceProvider.GetRequiredService<TowerDbContext>();

        await db.Guides.Where(candidate => candidate.Id == guide).ExecuteDeleteAsync();

        Assert.That(await db.GuideComments.CountAsync(), Is.Zero);
    }

    [Test]
    public async Task DeletingAnAccount_DeletesItsComments()
    {
        User author = await AddUserAsync("Ravah");
        User writer = await AddUserAsync("Vaton");
        int guide = await AddTargetAsync(CommentTarget.Guides, author);
        await AddCommentAsync(CommentTarget.Guides, guide, writer, "Hi", Morning);
        using IServiceScope scope = _factory.Services.CreateScope();
        TowerDbContext db = scope.ServiceProvider.GetRequiredService<TowerDbContext>();

        await db.Users.Where(user => user.Id == writer.Id).ExecuteDeleteAsync();

        Assert.That(await db.GuideComments.CountAsync(), Is.Zero);
    }

    // Every comment on the target, top-level ones with their replies after them, however many pages that takes.
    private static async Task<List<CommentDetails>> GetCommentsAsync(HttpClient client, CommentTarget target, int targetId)
    {
        List<CommentDetails> comments = [];
        int page = 1;
        CommentPage read;
        do
        {
            read = (await client.GetFromJsonAsync<CommentPage>($"{Url(target, targetId)}?page={page}", Json))!;
            foreach (CommentThread thread in read.Items)
            {
                comments.Add(thread.Comment);
                comments.AddRange(thread.Replies);
            }

            page++;
        }
        while ((page - 1) * CommentAccessor.PageSize < read.Total);

        return comments;
    }

    private static string Url(CommentTarget target, int targetId)
    {
        return $"/api/comments/{target.ToString().ToLowerInvariant()}/{targetId}";
    }

    private async Task<User> AddUserAsync(string? username, Role role = Role.User, bool isBanned = false)
    {
        using IServiceScope scope = _factory.Services.CreateScope();
        TowerDbContext db = scope.ServiceProvider.GetRequiredService<TowerDbContext>();
        User user = new User
        {
            SteamId = 76561198000000000 + await db.Users.CountAsync() + 1,
            Username = username,
            UserRole = role,
            IsBanned = isBanned,
        };
        db.Users.Add(user);
        await db.SaveChangesAsync();
        return user;
    }

    // Saved straight to the database. Returns the Id the comments route takes.
    private async Task<int> AddTargetAsync(CommentTarget target, User author)
    {
        using IServiceScope scope = _factory.Services.CreateScope();
        TowerDbContext db = scope.ServiceProvider.GetRequiredService<TowerDbContext>();
        string suffix = Guid.NewGuid().ToString("N");
        if (target == CommentTarget.News)
        {
            NewsArticle article = new NewsArticle
            {
                Slug = $"article-{suffix}",
                Category = NewsCategory.Announcement,
                AuthorId = author.Id,
                Title = "Article",
                Summary = "Summary",
                Body = "Body",
                PublishedAt = Morning,
            };
            db.NewsArticles.Add(article);
            await db.SaveChangesAsync();
            return article.Id;
        }
        else if (target == CommentTarget.Guides)
        {
            Guide guide = new Guide { Slug = Guid.NewGuid().ToString(), AuthorId = author.Id, Title = "Guide", Summary = "Summary", Body = "Body", PublishedAt = Morning };
            db.Guides.Add(guide);
            await db.SaveChangesAsync();
            return guide.Id;
        }

        Dictionary<string, int> items = await db.Items.ToDictionaryAsync(item => item.Slug, item => item.Id);
        Build build = new Build
        {
            Slug = Guid.NewGuid().ToString(),
            AuthorId = author.Id,
            PatchId = await db.Patches.Select(patch => patch.Id).FirstAsync(),
            Name = "Shadow Hunter",
            Summary = "Pick targets off from the smoke.",
            CrownId = items["shadowsmoke-crown"],
            AmuletId = items["stalking-amulet"],
            FirstWeaponId = items["talonflight-crossbow"],
            SecondWeaponId = items["ringblade"],
            AnchorId = items["last-wish"],
            ConsumableId = items["health-potion"],
            PublishedAt = Morning,
        };
        db.Builds.Add(build);
        await db.SaveChangesAsync();
        return build.Id;
    }

    private async Task<int> AddCommentAsync(CommentTarget target, int targetId, User author, string body, DateTimeOffset publishedAt, int? parentId = null, int? replyToId = null)
    {
        using IServiceScope scope = _factory.Services.CreateScope();
        TowerDbContext db = scope.ServiceProvider.GetRequiredService<TowerDbContext>();
        Comment comment = target switch
        {
            CommentTarget.News => new NewsComment { NewsArticleId = targetId, Body = body },
            CommentTarget.Guides => new GuideComment { GuideId = targetId, Body = body },
            _ => new BuildComment { BuildId = targetId, Body = body },
        };
        comment.AuthorId = author.Id;
        comment.ParentId = parentId;
        comment.ReplyToId = replyToId;
        comment.PublishedAt = publishedAt;
        db.Add(comment);
        await db.SaveChangesAsync();
        return comment.Id;
    }

    // Signed in as the user, with the cookie the app would set for them, or signed out.
    private HttpClient CreateClient(User? user = null)
    {
        HttpClient client = _factory.CreateClient(new WebApplicationFactoryClientOptions { AllowAutoRedirect = false, HandleCookies = false });
        if (user is not null)
        {
            CookieAuthenticationOptions options = _factory.Services.GetRequiredService<IOptionsMonitor<CookieAuthenticationOptions>>()
                .Get(CookieAuthenticationDefaults.AuthenticationScheme);
            ClaimsIdentity identity = new ClaimsIdentity([new Claim(ClaimTypes.NameIdentifier, user.Id.ToString())], CookieAuthenticationDefaults.AuthenticationScheme);
            AuthenticationTicket ticket = new AuthenticationTicket(new ClaimsPrincipal(identity), CookieAuthenticationDefaults.AuthenticationScheme);
            client.DefaultRequestHeaders.Add("Cookie", $"{options.Cookie.Name}={options.TicketDataFormat.Protect(ticket)}");
        }

        return client;
    }
}
