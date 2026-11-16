import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { ItemCard } from './ItemCard';
import { ThemeProvider } from '../providers/ThemeProvider';

const cleaver = {
  slug: 'wrath-cleaver',
  name: 'Rynshi\'s Wrath Cleaver',
  slot: 'Weapon',
  eternalSlug: 'rynshi',
  lore: 'The beast belongs here.',
  abilities: [
    {
      name: 'Cleave',
      description: 'A 4 hit melee combo.',
      mechanics: [],
      levels: [{ level: 1, damageText: '20 / 20 / 25 / 30', upgradeEffect: null, stats: [] }],
    },
    {
      name: 'Savage Leap',
      description: 'Jump and crush on landing.',
      mechanics: [
        { name: 'Crushing', definition: 'Ignores Fortitude.', unlockedAtLevel: 1 },
        { name: 'Stun', definition: 'Cannot act.', unlockedAtLevel: 1 },
      ],
      levels: [
        {
          level: 1,
          damageText: '45',
          upgradeEffect: null,
          stats: [{ name: 'Cooldown', unit: 'Seconds', value: 15 }, { name: 'AoE Range', unit: 'Meters', value: 1.5 }],
        },
        {
          level: 2,
          damageText: '45',
          upgradeEffect: null,
          stats: [{ name: 'Cooldown', unit: 'Seconds', value: 10 }, { name: 'AoE Range', unit: 'Meters', value: 1.5 }],
        },
        {
          level: 3,
          damageText: '45',
          upgradeEffect: 'Stun duration increased to 1 second',
          stats: [{ name: 'Cooldown', unit: 'Seconds', value: 10 }, { name: 'AoE Range', unit: 'Meters', value: 1.5 }],
        },
      ],
    },
  ],
};

function renderCard(item, eternalName) {
  render(
    <ThemeProvider>
      <MemoryRouter>
        <ItemCard item={item} eternalName={eternalName} />
      </MemoryRouter>
    </ThemeProvider>,
  );
  return screen.getByRole('article', { name: 'Rynshi\'s Wrath Cleaver' });
}

describe('ItemCard', () => {
  it('links the item\'s name to its page', () => {
    const card = renderCard(cleaver);

    expect(within(card).getByRole('link', { name: 'Rynshi\'s Wrath Cleaver' }))
      .toHaveAttribute('href', '/items/wrath-cleaver');
  });

  it('heads the card with the item\'s icon, slot, name and lore', () => {
    const card = renderCard(cleaver);

    // The icon is decorative, since the name is beside it.
    expect(within(card).getByRole('presentation').getAttribute('src')).toMatch(/wrath-cleaver\/icon\.webp/);
    expect(within(card).getByText('Weapon')).toBeInTheDocument();
    const name = within(card).getByRole('heading', { level: 3 });
    expect(name).toHaveTextContent('Rynshi\'s Wrath Cleaver');

    // The lore comes after the name and before the first ability.
    const lore = within(card).getByText('The beast belongs here.');
    const firstAbility = within(card).getAllByRole('heading', { level: 4 })[0];
    const follows = Node.DOCUMENT_POSITION_FOLLOWING;
    expect(name.compareDocumentPosition(lore) & follows).toBeTruthy();
    expect(lore.compareDocumentPosition(firstAbility) & follows).toBeTruthy();
  });

  it('names the item\'s eternal beside its slot when given one', () => {
    const card = renderCard(cleaver, 'Rynshi');

    const kind = within(card).getByText('Weapon', { exact: false });
    expect(kind).toHaveTextContent(/^Weapon - Rynshi$/);
    expect(within(kind).getByRole('link', { name: 'Rynshi' })).toHaveAttribute('href', '/eternals/rynshi');
  });

  it('shows the slot alone when not given an eternal', () => {
    const card = renderCard(cleaver);

    expect(within(card).getByText('Weapon')).toHaveTextContent(/^Weapon$/);
  });

  it('shows no icon for an item without one', () => {
    renderCard({ ...cleaver, slug: 'newcomer-blade' });

    expect(screen.queryByRole('presentation')).not.toBeInTheDocument();
  });

  it('shows each ability with its mechanics, description, damage and level 1 stats', () => {
    const card = renderCard(cleaver);

    expect(within(card).getAllByRole('heading', { level: 4 }).map((heading) => heading.textContent))
      .toEqual(['Cleave', 'Savage Leap', 'Upgrades']);
    const mechanics = within(card).getByRole('list', { name: 'Mechanics' });
    expect(within(mechanics).getAllByRole('listitem').map((chip) => chip.textContent))
      .toEqual(['Crushing', 'Stun']);
    expect(within(card).getByText('Jump and crush on landing.')).toBeInTheDocument();

    const stats = within(card).getAllByRole('term').map((term) => [term.textContent, term.nextSibling.textContent]);
    expect(stats).toEqual([
      ['Damage', '20 / 20 / 25 / 30'],
      ['Damage', '45'],
      ['Cooldown', '15s'],
      ['AoE Range', '1.5m'],
    ]);
  });

  it('lists the upgrades by level, naming the ability when there\'s more than one', () => {
    const card = renderCard(cleaver);

    const upgrades = within(card).getAllByRole('listitem').filter((item) => item.textContent.startsWith('II'));
    expect(upgrades.map((upgrade) => upgrade.textContent)).toEqual([
      'IISavage Leap: Cooldown reduced to 10s',
      'IIISavage Leap: Stun duration increased to 1 second',
    ]);
  });

  it('leaves the ability\'s name off the upgrades of an item with only one ability', () => {
    renderCard({ ...cleaver, abilities: [cleaver.abilities[1]] });

    expect(screen.getByText('Cooldown reduced to 10s').parentElement)
      .not.toHaveTextContent('Savage Leap:');
  });
});
