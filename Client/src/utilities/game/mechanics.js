// The distinct mechanics across an item's abilities, ordered by name.
export function getMechanics(item) {
  const byName = new Map(item.abilities.flatMap((ability) => ability.mechanics)
    .map((mechanic) => [mechanic.name, mechanic]));
  return [...byName.values()].sort((first, second) => first.name.localeCompare(second.name));
}

// The name as an embed's slug: "Airborne Attack" is airborne-attack.
export function getMechanicSlug(name) {
  return name.toLowerCase().replace(/['"’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}
