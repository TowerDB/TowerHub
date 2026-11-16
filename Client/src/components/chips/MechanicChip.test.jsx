import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { MechanicChip } from './MechanicChip';
import { ThemeProvider } from '../providers/ThemeProvider';

function renderChip(mechanic) {
  render(
    <ThemeProvider>
      <ul>
        <MechanicChip mechanic={mechanic} />
      </ul>
    </ThemeProvider>,
  );
  // Not a button: the chip takes focus for its tooltip but does nothing when clicked.
  return screen.getByRole('listitem');
}

describe('MechanicChip', () => {
  it('shows the mechanic\'s definition in a tooltip on hover', async () => {
    const chip = renderChip({ name: 'Stun', definition: 'The affected unit cannot act.', unlockedAtLevel: 1 });

    fireEvent.mouseOver(chip);

    expect(await screen.findByRole('tooltip')).toHaveTextContent('The affected unit cannot act.');
    expect(chip).toHaveAccessibleDescription('The affected unit cannot act.');
  });

  it('can be focused, so the tooltip doesn\'t depend on a mouse', () => {
    const chip = renderChip({ name: 'Stun', definition: 'The affected unit cannot act.', unlockedAtLevel: 1 });

    expect(chip).toHaveAttribute('tabindex', '0');
  });

  it('marks a mechanic that a later level unlocks', () => {
    const chip = renderChip({ name: 'Pass Through', definition: 'Hits every target.', unlockedAtLevel: 3 });

    expect(within(chip).getByText('III')).toBeInTheDocument();
  });
});
