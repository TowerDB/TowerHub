namespace Tower.Server.Models.Entities;

/// <summary>Something with its own address, made from its title or name.</summary>
public interface ISlugged
{
    string Slug { get; }
}
