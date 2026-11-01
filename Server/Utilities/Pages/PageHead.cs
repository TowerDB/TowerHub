namespace Tower.Server.Utilities.Pages;

/// <summary>What a link preview shows for a client page. Null fields keep index.html's own.</summary>
/// <param name="Title">The page's own title, without the site name.</param>
/// <param name="ImageUrl">An absolute address.</param>
/// <param name="Exists">False for an address that names nothing, such as an unknown guide.</param>
public record PageHead(string? Title = null, string? Description = null, string? ImageUrl = null, bool Exists = true);
