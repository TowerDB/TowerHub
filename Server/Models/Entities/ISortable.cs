namespace Tower.Server.Models.Entities;

/// <summary>Something listed newest first and ranked by how much people engage with it.</summary>
public interface ISortable
{
    int Id { get; }
    DateTimeOffset PublishedAt { get; }
}
