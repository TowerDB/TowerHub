using System.Security.Cryptography;
using System.Text;

namespace Tower.Server.Utilities.Auth;

/// <summary>
/// The key the Discord bot sends in <c>X-Bot-Key</c>, configured as <c>RateLimit:Reads:BotKey</c>.
/// With no key set, no request carries it.
/// </summary>
public class BotKey
{
    private const string Header = "X-Bot-Key";

    private readonly byte[]? _hash;

    public BotKey(IConfiguration configuration)
    {
        string? key = configuration["RateLimit:Reads:BotKey"];
        _hash = string.IsNullOrEmpty(key) ? null : Hash(key);
    }

    public bool IsSentBy(HttpRequest request)
    {
        string? sent = request.Headers[Header];
        if (_hash is null || string.IsNullOrEmpty(sent))
        {
            return false;
        }

        // Hashed so the comparison takes the same time whatever the length or the first wrong character.
        return CryptographicOperations.FixedTimeEquals(Hash(sent), _hash);
    }

    private static byte[] Hash(string key)
    {
        return SHA256.HashData(Encoding.UTF8.GetBytes(key));
    }
}
