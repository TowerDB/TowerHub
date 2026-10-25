import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { useToast } from '../../utilities/hooks/useToast';
import { ThemeProvider } from './ThemeProvider';
import { ToastProvider } from './ToastProvider';

function ToastButtons() {
  const showToast = useToast();

  return (
    <>
      <button type="button" onClick={() => showToast('First problem')}>First</button>
      <button type="button" onClick={() => showToast('Second problem')}>Second</button>
    </>
  );
}

function renderProvider() {
  render(
    <ThemeProvider>
      <ToastProvider>
        <ToastButtons />
      </ToastProvider>
    </ThemeProvider>,
  );
}

describe('ToastProvider', () => {
  it('shows a toast until it is closed', async () => {
    renderProvider();

    fireEvent.click(screen.getByRole('button', { name: 'First' }));
    expect(screen.getByRole('alert')).toHaveTextContent('First problem');

    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    await waitFor(() => expect(screen.queryByRole('alert')).not.toBeInTheDocument());
  });

  it('shows toasts one at a time, oldest first', async () => {
    renderProvider();

    fireEvent.click(screen.getByRole('button', { name: 'First' }));
    fireEvent.click(screen.getByRole('button', { name: 'Second' }));
    expect(screen.getAllByRole('alert')).toHaveLength(1);
    expect(screen.getByRole('alert')).toHaveTextContent('First problem');

    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('Second problem'));
  });
});
