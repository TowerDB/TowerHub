namespace Tower.Server.Models.Responses;

/// <summary>An eternal's set bonus as it was in the patch a build is locked to.</summary>
public record BuildSetBonus(string EternalSlug, string EternalName, string Name, string Description);
