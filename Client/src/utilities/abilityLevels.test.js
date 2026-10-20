import { describe, expect, it } from 'vitest';
import { withUnits, getUpgrades, toNumeral } from './abilityLevels';

function level(number, { damageText = null, upgradeEffect = null, stats = [] } = {}) {
  return { level: number, damageText, upgradeEffect, stats };
}

function stat(name, value, unit = 'Seconds') {
  return { name, value, unit };
}

describe('withUnits', () => {
  it('adds the unit\'s suffix and drops trailing zeros', () => {
    expect(withUnits(15, 'Seconds')).toBe('15s');
    expect(withUnits(1.5, 'Meters')).toBe('1.5m');
    expect(withUnits(25, 'Percent')).toBe('25%');
    expect(withUnits(3, 'Count')).toBe('3');
  });
});

describe('toNumeral', () => {
  it('writes levels as numerals', () => {
    expect([1, 2, 3].map(toNumeral)).toEqual(['I', 'II', 'III']);
  });
});

describe('getUpgrades', () => {
  it('describes a level without upgrade text by the stats it changes', () => {
    const upgrades = getUpgrades([{
      name: 'Savage Leap',
      levels: [
        level(1, { stats: [stat('Cooldown', 15), stat('Stun Duration', 0.5)] }),
        level(2, { stats: [stat('Cooldown', 10), stat('Stun Duration', 0.5)] }),
        level(3, { stats: [stat('Cooldown', 10), stat('Stun Duration', 0.5), stat('Bleed', 3)] }),
      ],
    }]);

    expect(upgrades).toEqual([
      { level: 2, abilityName: 'Savage Leap', text: 'Cooldown reduced to 10s' },
      { level: 3, abilityName: 'Savage Leap', text: 'Bleed now 3s' },
    ]);
  });

  it('describes a level with upgrade text by that text alone, not the stat changes it describes', () => {
    const upgrades = getUpgrades([{
      name: 'Savage Leap',
      levels: [
        level(1, { stats: [stat('Stun Duration', 0.5)] }),
        level(2, { stats: [stat('Stun Duration', 0.5)] }),
        level(3, { stats: [stat('Stun Duration', 1)], upgradeEffect: 'Stun duration increased to 1 second' }),
      ],
    }]);

    expect(upgrades).toEqual([
      { level: 3, abilityName: 'Savage Leap', text: 'Stun duration increased to 1 second' },
    ]);
  });

  it('lets one ability\'s upgrade text stand for everything the item\'s level changes', () => {
    const upgrades = getUpgrades([
      {
        name: 'Slash and Smash',
        levels: [level(1, { stats: [stat('Ammo', 6)] }), level(2, { stats: [stat('Ammo', 6)] }), level(3, { stats: [stat('Ammo', 12)] })],
      },
      {
        name: 'Make them Prey',
        levels: [level(1), level(2), level(3, { upgradeEffect: 'Duration increased to 4 seconds' })],
      },
    ]);

    expect(upgrades).toEqual([
      { level: 3, abilityName: 'Make them Prey', text: 'Duration increased to 4 seconds' },
    ]);
  });

  it('never lists damage changes, since damage is free text', () => {
    const upgrades = getUpgrades([{
      name: 'Boom-Crack',
      levels: [level(1, { damageText: '15' }), level(2, { damageText: '10' }), level(3, { damageText: '10' })],
    }]);

    expect(upgrades).toEqual([]);
  });

  it('lists level 2 before level 3, each in ability order', () => {
    const upgrades = getUpgrades([
      { name: 'First', levels: [level(1, { stats: [stat('Cooldown', 15)] }), level(2, { stats: [stat('Cooldown', 12)] }), level(3, { stats: [stat('Cooldown', 12)] })] },
      { name: 'Second', levels: [level(1, { stats: [stat('Cooldown', 9)] }), level(2, { stats: [stat('Cooldown', 8)] }), level(3, { upgradeEffect: 'B' })] },
    ]);

    expect(upgrades.map((upgrade) => `${upgrade.level} ${upgrade.abilityName}`))
      .toEqual(['2 First', '2 Second', '3 Second']);
  });

  it('returns nothing for abilities without levels', () => {
    expect(getUpgrades([{ name: 'Passive', levels: [] }])).toEqual([]);
  });
});
