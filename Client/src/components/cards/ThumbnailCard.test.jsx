import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { ThemeProvider } from '../providers/ThemeProvider';
import { ThumbnailCard } from './ThumbnailCard';

function renderCard(props) {
  render(
    <ThemeProvider>
      <MemoryRouter>
        <ThumbnailCard to="/news/patch-0-24" title="Patch 0.24" {...props} />
      </MemoryRouter>
    </ThemeProvider>,
  );
  return screen.getByRole('link');
}

describe('ThumbnailCard', () => {
  it('links to its page, with the thumbnail above the overline, title and summary', () => {
    const card = renderCard({
      imageUrl: 'thumbnail.webp',
      overline: 'Patch notes',
      summary: 'Ravah\'s cooldowns come down.',
    });

    expect(card).toHaveAttribute('href', '/news/patch-0-24');
    expect(screen.getByRole('presentation')).toHaveAttribute('src', 'thumbnail.webp');
    expect(screen.getByRole('heading', { level: 3 })).toHaveTextContent('Patch 0.24');
    expect(card).toHaveTextContent('Patch notesPatch 0.24Ravah\'s cooldowns come down.');
  });

  it('shows the fallback image and the title alone when it has nothing else', () => {
    const card = renderCard();

    expect(screen.getByRole('presentation')).toHaveAttribute('src', expect.stringContaining('fallback'));
    expect(card).toHaveTextContent(/^Patch 0\.24$/);
  });
});
