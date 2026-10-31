using Tower.Server.Enums;

namespace Tower.Server.Models.Guides;

/// <summary>What decides who can edit and delete a guide.</summary>
public record GuideOwner(int AuthorId, GuideCategory Category, bool IsPublished);
