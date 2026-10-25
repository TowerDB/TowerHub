namespace Tower.Server.Enums;

/// <summary>The order a list comes in. Each controller decides which it offers, and anything tied comes newest first.</summary>
public enum Sort
{
    Latest,
    Trending,
    Top,
}
