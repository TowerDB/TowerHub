using System.Linq.Expressions;
using Tower.Server.Models.Entities;
using Tower.Server.Models.Responses;

namespace Tower.Server.Utilities;

/// <summary>Query expressions that more than one accessor uses.</summary>
public static class Expressions
{
    // An expression rather than a method, so EF Core can translate it into each query that uses it.
    public static readonly Expression<Func<AbilityLevel, AbilityLevelDetails>> ToAbilityLevelDetails = level => new AbilityLevelDetails(
        level.Level,
        level.DamageText,
        level.UpgradeEffect,
        level.Stats.OrderBy(stat => stat.Stat.Name)
            .Select(stat => new AbilityStatValue(stat.Stat.Name, stat.Stat.Unit, stat.Value))
            .ToList());

    // Whether the user can edit or delete the comment, and who a reply answers, is filled in afterwards.
    public static readonly Expression<Func<Comment, CommentDetails>> ToCommentDetails = comment => new CommentDetails(
        comment.Id,
        comment.ParentId,
        comment.ReplyToId ?? comment.ParentId,
        null,
        null,
        null,
        comment.AuthorId,
        comment.Author.Username,
        comment.Author.AvatarUrl,
        comment.Body,
        comment.PublishedAt,
        comment.UpdatedAt,
        false,
        false);

    // Declared after ToAbilityLevelDetails, as static fields initialize in order.
    public static readonly Expression<Func<AbilityVersion, AbilityDetails>> ToAbilityDetails = ability => new AbilityDetails(
        ability.Name,
        ability.Description,
        ability.Mechanics.OrderBy(mechanic => mechanic.UnlockedAtLevel)
            .ThenBy(mechanic => mechanic.Mechanic.Name)
            .Select(mechanic => new AbilityMechanicSummary(mechanic.Mechanic.Name, mechanic.Mechanic.Definition, mechanic.UnlockedAtLevel))
            .ToList(),
        ability.Levels.OrderBy(level => level.Level)
            .AsQueryable()
            .Select(ToAbilityLevelDetails)
            .ToList());
}
