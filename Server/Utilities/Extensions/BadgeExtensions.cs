using System.Diagnostics.CodeAnalysis;
using Tower.Server.Models.Entities;
using Tower.Server.Models.Responses;

namespace Tower.Server.Utilities.Extensions;

public static class BadgeExtensions
{
    /// <summary>
    /// The summary of a badge, or null when there's none, such as a user showing no badge. Queries call this in their
    /// final projection, where EF reads the badge and runs it afterwards.
    /// </summary>
    [return: NotNullIfNotNull(nameof(badge))]
    public static BadgeSummary? ToSummary(this Badge? badge)
    {
        return badge is null ? null : new BadgeSummary(badge.Id, badge.Name, badge.Description);
    }
}
