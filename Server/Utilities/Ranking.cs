namespace Tower.Server.Utilities;

/// <summary>What the trending and top sorts weigh. Each accessor orders its own lists by them.</summary>
public static class Ranking
{
    /// <summary>So a single 5 can't put something at the top.</summary>
    public const int TopMinimumRatings = 5;

    /// <summary>How far back trending counts ratings and comments.</summary>
    public static readonly TimeSpan TrendingWindow = TimeSpan.FromDays(7);
}
