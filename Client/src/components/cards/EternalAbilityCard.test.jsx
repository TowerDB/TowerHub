import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { EternalAbilityCard } from './EternalAbilityCard';
import { ThemeProvider } from '../providers/ThemeProvider';

const curtainCall = {
  name: 'Curtain Call',
  description: 'Pull in distant enemies, stunning them.',
  mechanics: [{ name: 'Stun', definition: 'Cannot act.', unlockedAtLevel: 1 }],
  levels: [{
    level: 1,
    damageText: '35',
    upgradeEffect: null,
    stats: [{ name: 'Cooldown', unit: 'Seconds', value: 25 }],
  }],
};

function renderCard(eternalSlug) {
  render(
    <ThemeProvider>
      <EternalAbilityCard ability={curtainCall} eternalSlug={eternalSlug} />
    </ThemeProvider>,
  );
  return screen.getByRole('article', { name: 'Curtain Call' });
}

describe('EternalAbilityCard', () => {
  it('heads the card with the ability\'s icon, kind and name', () => {
    const card = renderCard('dahla');

    // The icon is decorative, since the name is beside it.
    expect(within(card).getByRole('presentation').getAttribute('src')).toMatch(/dahla\/ability\.webp/);
    expect(within(card).getByText('Eternal ability')).toBeInTheDocument();
    expect(within(card).getByRole('heading', { level: 3 })).toHaveTextContent('Curtain Call');
  });

  it('shows the ability\'s mechanics, description, damage and stats without repeating its name', () => {
    const card = renderCard('dahla');

    expect(within(card).getAllByText('Curtain Call')).toHaveLength(1);
    expect(within(card).getByRole('list', { name: 'Mechanics' })).toHaveTextContent('Stun');
    expect(within(card).getByText('Pull in distant enemies, stunning them.')).toBeInTheDocument();
    expect(within(card).getAllByRole('term').map((term) => [term.textContent, term.nextSibling.textContent]))
      .toEqual([['Damage', '35'], ['Cooldown', '25s']]);
  });

  it('shows no icon for an eternal without one', () => {
    renderCard('newcomer');

    expect(screen.queryByRole('presentation')).not.toBeInTheDocument();
  });
});
