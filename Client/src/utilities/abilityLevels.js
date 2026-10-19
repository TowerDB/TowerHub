const unitSuffixes = {
  Seconds: 's',
  Meters: 'm',
  Percent: '%',
};

// A stat's value with its unit, such as "15s" or "1.5m".
export function withUnits(value, unit) {
  return `${Number(value)}${unitSuffixes[unit] ?? ''}`;
}

// Levels are written as numerals in game, so level 3 is "III".
export function toNumeral(level) {
  return ['I', 'II', 'III'][level - 1];
}

// The upgrade an item gains at each level past the first, as { level, abilityName, text }. A level
// with upgrade text on any of the item's abilities is that text alone: the level's other changes,
// on any ability, are what the text describes. A level without any is described by its stat
// changes. Damage is free text that can't be compared, so its changes are never listed.
export function getUpgrades(abilities) {
  return [2, 3].flatMap((level) => {
    const described = abilities.flatMap((ability) => {
      const text = findLevel(ability, level)?.upgradeEffect;
      return text ? [{ level, abilityName: ability.name, text }] : [];
    });

    if (described.length > 0) {
      return described;
    }
    else {
      return abilities.flatMap((ability) => describeStatChanges(ability, level)
        .map((text) => ({ level, abilityName: ability.name, text })));
    }
  });
}

function findLevel(ability, level) {
  return ability.levels.find((other) => other.level === level);
}

// Compares two levels of an ability and returns a list of the stat changes
function describeStatChanges(ability, level) {
  const current = findLevel(ability, level);
  const previous = findLevel(ability, level - 1);
  if (!current || !previous) {
    return [];
  }

  return current.stats.flatMap((stat) => {
    const before = previous.stats.find((other) => other.name === stat.name);
    const value = withUnits(stat.value, stat.unit);
    if (!before) {
      // This is a new effect
      return [`${stat.name} now ${value}`];
    }
    else if (stat.value < before.value) {
      return [`${stat.name} reduced to ${value}`];
    }
    else if (stat.value > before.value) {
      return [`${stat.name} increased to ${value}`];
    }
    else {
      return [];
    }
  });
}
