using Tower.Server.Enums;

namespace Tower.Server.Utilities.Cache;

/// <summary>The key is the guide's or article's slug, or the build's or author's Id, and null for the kinds that name no one thing.</summary>
public record CacheSignal(CacheSignalKind Kind, string? Key);
