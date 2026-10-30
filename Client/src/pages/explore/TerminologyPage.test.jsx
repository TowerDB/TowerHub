import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ThemeProvider } from '../../components/providers/ThemeProvider';
import { TerminologyPage } from './TerminologyPage';

// Bind's definition mentions stunning, so a filter that matched definitions would keep it.
const terms = [
  { name: 'AoE', definition: 'Area of Effect.' },
  { name: 'Bind', definition: 'The affected unit is stunned if they attempt to sprint or dodge.' },
  { name: 'Stun', definition: 'The affected unit can\'t act.' },
  { name: 'Stun Immunity', definition: 'The affected unit can\'t be stunned.' },
];

function renderPage(response = Promise.resolve(Response.json(terms))) {
  vi.stubGlobal('fetch', vi.fn(() => response));
  render(
    <ThemeProvider>
      <MemoryRouter>
        <TerminologyPage />
      </MemoryRouter>
    </ThemeProvider>,
  );
}

function type(text) {
  fireEvent.change(screen.getByRole('searchbox', { name: 'Filter terms' }), { target: { value: text } });
}

function getTermNames() {
  return screen.getAllByRole('rowheader').map((cell) => cell.textContent);
}

describe('TerminologyPage', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('shows placeholder rows while the terms load', () => {
    renderPage(new Promise(() => {}));

    expect(screen.getByRole('progressbar', { name: 'Loading terms' })).toBeInTheDocument();
  });

  it('lists every term beside its definition, in the API\'s order', async () => {
    renderPage();

    const row = (await screen.findByRole('rowheader', { name: 'AoE' })).closest('tr');

    expect(fetch).toHaveBeenCalledWith('/api/mechanics', expect.anything());
    expect(getTermNames()).toEqual(['AoE', 'Bind', 'Stun', 'Stun Immunity']);
    expect(within(row).getByRole('cell', { name: 'Area of Effect.' })).toBeInTheDocument();
    expect(screen.getByText('4 terms')).toBeInTheDocument();
  });

  it('keeps the terms whose name contains the filter, ignoring case, without asking the API again', async () => {
    renderPage();
    await screen.findByRole('rowheader', { name: 'AoE' });

    type(' stun ');

    expect(getTermNames()).toEqual(['Stun', 'Stun Immunity']);
    expect(screen.getByText('2 terms')).toBeInTheDocument();
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it('says when no term matches', async () => {
    renderPage();
    await screen.findByRole('rowheader', { name: 'AoE' });

    type('Nothing');

    expect(screen.queryAllByRole('rowheader')).toEqual([]);
    expect(screen.getByText('No terms match your filter.')).toBeInTheDocument();
    expect(screen.getByText('0 terms')).toBeInTheDocument();
  });
});
