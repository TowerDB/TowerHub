namespace Tower.Server.Models.Steam;

/// <param name="NewsItems">Newest first.</param>
public record SteamAppNews(List<SteamNewsItem> NewsItems);
