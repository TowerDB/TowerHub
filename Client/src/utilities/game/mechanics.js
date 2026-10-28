// The distinct mechanics across an item's abilities, ordered by name.
export function getMechanics(item) {
  const byName = new Map(item.abilities.flatMap((ability) => ability.mechanics)
    .map((mechanic) => [mechanic.name, mechanic]));
  return [...byName.values()].sort((first, second) => first.name.localeCompare(second.name));
}
