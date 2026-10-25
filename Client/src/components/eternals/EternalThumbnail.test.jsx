import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { EternalThumbnail } from './EternalThumbnail';
import { ThemeProvider } from '../providers/ThemeProvider';

function renderThumbnail(eternal) {
  render(
    <ThemeProvider>
      <MemoryRouter>
        <EternalThumbnail eternal={eternal} />
      </MemoryRouter>
    </ThemeProvider>,
  );
}

describe('EternalThumbnail', () => {
  it('links to the eternal\'s page and shows its name, title and portrait', () => {
    renderThumbnail({
      slug: 'ravah',
      name: 'Ravah',
      title: 'The Fading Huntress',
      isActive: true,
    });

    const link = screen.getByRole('link', { name: 'Ravah The Fading Huntress' });
    expect(link).toHaveAttribute('href', '/eternals/ravah');
    // The image is decorative, since the name is already in the link text.
    expect(screen.getByRole('presentation').getAttribute('src')).toMatch(/ravah\/thumbnail\.webp$/);
  });

  it('labels an eternal that is out of rotation', () => {
    renderThumbnail({
      slug: 'tsubo',
      name: 'Tsu\'bo',
      title: 'The Stray',
      isActive: false,
    });

    expect(screen.getByRole('link', { name: 'Tsu\'bo The Stray Out of rotation' })).toBeInTheDocument();
  });

  it('leaves the label off an eternal in rotation', () => {
    renderThumbnail({
      slug: 'ravah',
      name: 'Ravah',
      title: 'The Fading Huntress',
      isActive: true,
    });

    expect(screen.queryByText('Out of rotation')).not.toBeInTheDocument();
  });

  it('shows no image for an eternal without portrait art', () => {
    renderThumbnail({
      slug: 'newcomer',
      name: 'Newcomer',
      title: 'The Unpainted',
      isActive: true,
    });

    expect(screen.getByRole('link', { name: 'Newcomer The Unpainted' })).toBeInTheDocument();
    expect(screen.queryByRole('presentation')).not.toBeInTheDocument();
  });
});
