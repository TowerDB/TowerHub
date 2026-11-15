namespace Tower.Server.Enums;

/// <summary>What changed on one replica that the others have cached.</summary>
public enum CacheSignalKind
{
    /// <summary>One guide, by slug.</summary>
    Guide,
    /// <summary>One build, by Id.</summary>
    Build,
    /// <summary>One news article, by slug.</summary>
    NewsArticle,
    /// <summary>Every guide and build by one author, by user Id.</summary>
    Author,
    /// <summary>Every guide, build and news article.</summary>
    Content,
    /// <summary>A new patch was imported.</summary>
    GameData,
    /// <summary>Only says a replica is there; no cache reacts to it.</summary>
    Heartbeat,
    /// <summary>Never sent: a replica raises it to itself when it may have missed signals.</summary>
    Everything,
}
