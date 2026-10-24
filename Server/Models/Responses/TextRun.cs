using Tower.Server.Enums;

namespace Tower.Server.Models.Responses;

/// <param name="Kind">Added or Removed, or null for text both versions have.</param>
public record TextRun(string Text, ChangeKind? Kind);
