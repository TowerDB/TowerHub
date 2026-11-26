import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ThemeProvider } from '../providers/ThemeProvider';
import { UserBadge } from './UserBadge';

function renderBadge(badge) {
  return render(<ThemeProvider><UserBadge badge={badge} /></ThemeProvider>);
}

describe('UserBadge', () => {
  it.each([
    [1, 'img[src*="logo"]'],
    [2, '[data-testid="VerifiedOutlinedIcon"]'],
    [3, 'img[src*="bonfire"]'],
    [4, '[data-testid="TheatersOutlinedIcon"]'],
  ])('draws the icon for badge %i', (id, icon) => {
    const { container } = renderBadge({ id, name: 'Badge', description: 'A badge' });

    expect(container.querySelectorAll('svg, img')).toHaveLength(1);
    expect(container.querySelector(icon)).toBeInTheDocument();
  });

  it('shows the name and description as a tooltip', async () => {
    renderBadge({ id: 3, name: 'Bonfire Studios', description: 'This user is a developer' });

    fireEvent.mouseOver(document.querySelector('img'));

    const tooltip = await screen.findByRole('tooltip');
    expect(tooltip).toHaveTextContent('Bonfire Studios');
    expect(tooltip).toHaveTextContent('This user is a developer');
  });

  it.each([3, 2])('applies the styles a caller passes to badge %i, which sx arrays inside arrays lose', (id) => {
    const { container } = render(
      <ThemeProvider>
        <UserBadge badge={{ id, name: 'Badge', description: 'A badge' }} sx={{ ml: 5 }} />
      </ThemeProvider>,
    );

    expect(getComputedStyle(container.querySelector('svg, img')).marginLeft).toBe('40px');
  });

  it('shows nothing for a badge with no icon', () => {
    const { container } = renderBadge({ id: 99, name: 'Badge', description: 'A badge' });

    expect(container.querySelectorAll('svg, img')).toHaveLength(0);
  });

  it('shows nothing without a badge', () => {
    const { container } = renderBadge(null);

    expect(container.querySelectorAll('svg, img')).toHaveLength(0);
  });
});
