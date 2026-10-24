namespace Tower.Server.Models.Steam;

/// <summary>What Steam's ISteamNews/GetNewsForApp/v2 returns.</summary>
public record SteamNewsResponse(SteamAppNews AppNews);
