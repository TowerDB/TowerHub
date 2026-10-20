import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { Footer } from './Footer';
import { ThemeProvider } from '../ThemeProvider';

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
    ['Items', '/items'],
    ['Guides', '/guides'],
    ['Builds', '/builds'],
    ['News', '/news'],
    ['Privacy Policy', '/privacy'],
  ])('links to %s at %s', (name, href) => {
    renderFooter();

    expect(screen.getByRole('link', { name })).toHaveAttribute('href', href);
  });

  it('opens the official Arkheron site in a new tab', () => {
    renderFooter();

    const link = screen.getByRole('link', { name: 'Official Arkheron' });
    expect(link).toHaveAttribute('href', 'https://www.arkheron.com/');
    expect(link).toHaveAttribute('target', '_blank');
  });
});
