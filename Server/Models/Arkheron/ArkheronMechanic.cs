namespace Tower.Server.Models.Arkheron;

/// <param name="LevelMask">A number in a string. Bit n is set when the mechanic applies at level n.</param>
public record ArkheronMechanic(string Name, string Definition, string LevelMask);
