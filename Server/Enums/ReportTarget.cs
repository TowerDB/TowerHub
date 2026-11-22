namespace Tower.Server.Enums;

/// <summary>What a report is on. Each has its own reports table. The names are plural because they appear in the route.</summary>
public enum ReportTarget
{
    Guides,
    Builds,
    NewsComments,
    GuideComments,
    BuildComments,
    Clips,
}
