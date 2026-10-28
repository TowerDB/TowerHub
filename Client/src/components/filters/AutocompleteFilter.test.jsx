import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ThemeProvider } from '../providers/ThemeProvider';
import { AutocompleteFilter } from './AutocompleteFilter';

function renderFilter({ value = '', search = vi.fn(() => Promise.resolve(['Ravah', 'Ravager'])) } = {}) {
  const onChange = vi.fn();
  render(
    <ThemeProvider>
      <AutocompleteFilter label="Author" value={value} onChange={onChange} search={search} />
    </ThemeProvider>,
  );
  return { search, onChange };
}

// Focused first, as MUI puts the text of an unfocused input back to its value.
function type(text) {
  const combobox = screen.getByRole('combobox', { name: 'Author' });
  fireEvent.focus(combobox);
  fireEvent.change(combobox, { target: { value: text } });
}

// Longer than the 250ms the search waits for typing to pause.
async function pause() {
  await act(() => new Promise((resolve) => setTimeout(resolve, 300)));
}

describe('AutocompleteFilter', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('searches only from 3 characters', async () => {
    const { search } = renderFilter();

    type('Ra');
    await pause();

    expect(search).not.toHaveBeenCalled();
    expect(screen.getByText('Type at least 3 characters')).toBeInTheDocument();
  });

  it('searches once typing pauses, for the text typed last', async () => {
    const { search } = renderFilter();

    type('Rav');
    type('Rava');

    await waitFor(() => expect(search).toHaveBeenCalledWith('Rava', expect.any(AbortSignal)));
    expect(search).toHaveBeenCalledTimes(1);
  });

  it('offers what the search finds, and chooses one', async () => {
    const { onChange } = renderFilter();

    type('Rav');
    await screen.findByRole('option', { name: 'Ravager' });
    expect(screen.getAllByRole('option').map((option) => option.textContent)).toEqual(['Ravah', 'Ravager']);
    fireEvent.click(screen.getByRole('option', { name: 'Ravager' }));

    expect(onChange).toHaveBeenCalledWith('Ravager');
  });

  it('says when the search finds nothing', async () => {
    renderFilter({ search: () => Promise.resolve([]) });

    type('Nobody');

    expect(await screen.findByText('No results')).toBeInTheDocument();
  });

  it('shows the option chosen', () => {
    renderFilter({ value: 'Ravah' });

    expect(screen.getByRole('combobox', { name: 'Author' })).toHaveValue('Ravah');
  });
});
