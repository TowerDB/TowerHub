using System.Text.Json;
using Tower.Server.Models.Arkheron;

namespace Tower.Server.Utilities.Cache;

/// <summary>Reads game data from the Arkheron API.</summary>
public class ArkheronClient(HttpClient http)
{
    // Fails on a missing or null field rather than importing a build it only half read.
    private static readonly JsonSerializerOptions JsonOptions = new(JsonSerializerDefaults.Web)
    {
        RespectNullableAnnotations = true,
        RespectRequiredConstructorParameters = true,
    };

    /// <summary>The current build's version and when it was generated.</summary>
    public async Task<ArkheronIndex> GetIndexAsync(CancellationToken cancellationToken)
    {
        return await http.GetFromJsonAsync<ArkheronIndex>("items/index.json", JsonOptions, cancellationToken) ?? throw new InvalidOperationException("The Arkheron API returned no index.");
    }

    /// <summary>Every item, eternal and anchor in the build, in English.</summary>
    public async Task<ArkheronLocale> GetLocaleAsync(string version, CancellationToken cancellationToken)
    {
        return await http.GetFromJsonAsync<ArkheronLocale>($"items/en-US.json?version={Uri.EscapeDataString(version)}", JsonOptions, cancellationToken) ?? throw new InvalidOperationException("The Arkheron API returned no game data.");
    }
}
