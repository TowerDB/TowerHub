using Microsoft.AspNetCore.Mvc;
using Tower.Server.Accessors;
using Tower.Server.Models.Responses;

namespace Tower.Server.Controllers;

[ApiController]
[Route("api/[controller]")]
public class SystemController(SystemAccessor system, GuideAccessor guides) : ControllerBase
{
    private const int MinQueryLength = 2;
    private const int SearchTakePerKind = 10;

    [HttpGet("gamedata")]
    public async Task<GameDataResponse> GetGameDataAsync(CancellationToken cancellationToken)
    {
        return await system.GetGameDataAsync(cancellationToken);
    }

    /// <summary>Eternals, items and guides matching q by name. Fewer than 2 characters matches nothing.</summary>
    [HttpGet("search")]
    public async Task<List<SearchResult>> SearchAsync(string? q, CancellationToken cancellationToken)
    {
        string text = q?.Trim() ?? "";
        if (text.Length < MinQueryLength)
        {
            return [];
        }

        List<SearchResult> results = await system.SearchAsync(text, SearchTakePerKind, cancellationToken);
        results.AddRange(await guides.SearchAsync(text, SearchTakePerKind, cancellationToken));
        return results;
    }
}
