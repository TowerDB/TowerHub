import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { Footer } from './Footer';
import { ThemeProvider } from '../providers/ThemeProvider';

function renderFooter() {
  render(
    <ThemeProvider>
      <MemoryRouter>
        <Footer />
      </MemoryRouter>
    </ThemeProvider>,
  );
}

describe('Footer', () => {
  it.each([
    ['Eternals', '/eternals'],
    ['Items', '/explore/items'],
    ['Maps', '/explore/maps'],
    ['Monsters', '/explore/monsters'],
    ['Terminology', '/explore/terminology'],
    ['Guides', '/guides'],
    ['Builds', '/builds'],
    ['News', '/news'],
    ['Privacy Policy', '/privacy'],
  ])('links to %s at %s', (name, href) => {
    renderFooter();

    expect(screen.getByRole('link', { name })).toHaveAttribute('href', href);
  });

  it('links Discord to the server in a new tab', () => {
    renderFooter();

    const link = screen.getByRole('link', { name: 'Discord' });
    expect(link).toHaveAttribute('href', 'https://discord.gg/XxHMzADqUE');
    expect(link).toHaveAttribute('target', '_blank');
  });

  it('links Support Us to Patreon in a new tab', () => {
    renderFooter();

    const link = screen.getByRole('link', { name: 'Support Us' });
    expect(link).toHaveAttribute('href', 'https://www.patreon.com/cw/TowerHub');
    expect(link).toHaveAttribute('target', '_blank');
  });

  it('links Contact to the support email in the same tab', () => {
    renderFooter();

    const link = screen.getByRole('link', { name: 'Contact' });
    expect(link).toHaveAttribute('href', 'mailto:support@towerhub.io');
    expect(link).not.toHaveAttribute('target');
  });
});
