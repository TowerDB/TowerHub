import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { ThemeProvider } from '../../components/providers/ThemeProvider';
import { ExplorePage } from './ExplorePage';

describe('ExplorePage', () => {
  it('links to items, maps, terminology and the Discord', () => {
    render(
      <ThemeProvider>
        <MemoryRouter><ExplorePage /></MemoryRouter>
      </ThemeProvider>,
    );

    expect(screen.getByRole('link', { name: 'Items' })).toHaveAttribute('href', '/explore/items');
    expect(screen.getByRole('link', { name: 'Maps' })).toHaveAttribute('href', '/explore/maps');
    expect(screen.getByRole('link', { name: 'Terminology' })).toHaveAttribute('href', '/explore/terminology');
    expect(screen.getByRole('link', { name: 'Monsters' })).toHaveAttribute('href', '/explore/monsters');
    const discord = screen.getByRole('link', { name: 'Join our Discord' });
    expect(discord).toHaveAttribute('href', 'https://discord.gg/XxHMzADqUE');
    expect(discord).toHaveAttribute('target', '_blank');
  });
});
