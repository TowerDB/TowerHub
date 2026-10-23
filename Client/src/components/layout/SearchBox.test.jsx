import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ThemeProvider } from '../ThemeProvider';
import { SearchBox } from './SearchBox';

const results = [
  { kind: 'Eternal', name: 'Ravah', slug: 'ravah', guideId: null },
  { kind: 'Guide', name: 'Ravah 101', slug: 'ravah', guideId: 7 },
];

function renderSearch() {
  const fetchMock = vi.fn(() => Promise.resolve(Response.json(results)));
  vi.stubGlobal('fetch', fetchMock);
  render(
    <ThemeProvider>
      <MemoryRouter>
        <SearchBox />
      </MemoryRouter>
    </ThemeProvider>,
  );
  return fetchMock;
}

describe('SearchBox', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('searches once typing pauses, and shows each result with its type', async () => {
    const fetchMock = renderSearch();
    const input = screen.getByRole('combobox', { name: 'Search' });

    fireEvent.change(input, { target: { value: 'ra' } });
    fireEvent.change(input, { target: { value: 'rav' } });
    expect(fetchMock).not.toHaveBeenCalled();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(300);
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0][0]).toBe('/api/system/search?q=rav');
    expect(screen.getByText('Ravah 101')).toBeInTheDocument();
    expect(screen.getByText('Eternal')).toBeInTheDocument();
    expect(screen.getByText('Guide')).toBeInTheDocument();
  });
});
