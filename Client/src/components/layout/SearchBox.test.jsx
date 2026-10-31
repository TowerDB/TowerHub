import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ThemeProvider } from '../providers/ThemeProvider';
import { SearchBox } from './SearchBox';

const results = [
  { kind: 'Eternal', name: 'Ravah', slug: 'ravah' },
  { kind: 'Guide', name: 'Ravah 101', slug: 'ravah-101' },
  { kind: 'Build', name: 'Ravah burst', slug: 'ravah-burst' },
  { kind: 'News', name: 'Ravah patch notes', slug: 'ravah-patch-notes' },
];

function Address() {
  const { pathname } = useLocation();
  return <p>At {pathname}</p>;
}

function renderSearch(showShortcut = false) {
  const fetchMock = vi.fn(() => Promise.resolve(Response.json(results)));
  vi.stubGlobal('fetch', fetchMock);
  render(
    <ThemeProvider>
      <MemoryRouter>
        <SearchBox showShortcut={showShortcut} />
        <Address />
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
    expect(screen.getByText('Build')).toBeInTheDocument();
    expect(screen.getByText('News')).toBeInTheDocument();
  });

  it.each([
    ['Ravah 101', '/guides/ravah-101'],
    ['Ravah burst', '/builds/ravah-burst'],
  ])('opens %s by its slug', async (name, path) => {
    renderSearch();

    fireEvent.change(screen.getByRole('combobox', { name: 'Search' }), { target: { value: 'rav' } });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(300);
    });
    fireEvent.click(screen.getByRole('option', { name: new RegExp(`^${name}`) }));

    expect(screen.getByText(`At ${path}`)).toBeInTheDocument();
  });

  it('does not search until 3 characters are typed', async () => {
    const fetchMock = renderSearch();
    const input = screen.getByRole('combobox', { name: 'Search' });

    fireEvent.change(input, { target: { value: 'ra' } });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(300);
    });

    expect(fetchMock).not.toHaveBeenCalled();
    expect(screen.getByText('Type at least 3 characters')).toBeInTheDocument();
  });

  it('explains the keyboard shortcut hint', () => {
    renderSearch(true);

    expect(screen.getByLabelText('Press / to focus search')).toBeInTheDocument();
  });
});
