using System.Text.Json;
using System.Text.Json.Serialization;
using Tower.Server.Models.Clips;
using Tower.Server.Utilities;

namespace Tower.Server.Tests;

// Fixtures/ClipLinks.json is read by the client's clips.test.js too, as parseClipLink must agree with this.
public class ClipLinksTests
{
    public record ClipLinkCase(string Link, ClipVideo? Video);

    private static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web)
    {
        Converters = { new JsonStringEnumConverter() },
    };

    private static IEnumerable<TestCaseData> Cases()
    {
        string path = Path.Combine(AppContext.BaseDirectory, "Fixtures", "ClipLinks.json");
        List<ClipLinkCase> cases = JsonSerializer.Deserialize<List<ClipLinkCase>>(File.ReadAllText(path), Json)!;
        foreach (ClipLinkCase testCase in cases)
        {
            yield return new TestCaseData(testCase).SetArgDisplayNames(testCase.Link);
        }
    }

    [TestCaseSource(nameof(Cases))]
    public void Parse_ReadsTheVideoOfEveryLinkInTheSharedCases_OrNothingForOneThatIsntAClip(ClipLinkCase testCase)
    {
        Assert.That(ClipLinks.Parse(testCase.Link), Is.EqualTo(testCase.Video));
    }
}
