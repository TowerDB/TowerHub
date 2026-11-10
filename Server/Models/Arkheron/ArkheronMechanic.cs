namespace Tower.Server.Models.Arkheron;

/// <param name="Levels">Every level the mechanic applies at.</param>
public record ArkheronMechanic(string Name, string Definition, List<short> Levels);
