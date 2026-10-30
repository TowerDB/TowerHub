import { act, fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { useArrowFocus } from './useArrowFocus';

const labels = ['First', 'Second', 'Third'];

function Row() {
  const arrowFocus = useArrowFocus(labels.length);

  return labels.map((label, index) => (
    <button
      key={label}
      {...arrowFocus.getItemProps(index)}
      onKeyDown={(event) => arrowFocus.handleKeyDown(event, index)}
    >
      {label}
    </button>
  ));
}

function press(key) {
  fireEvent.keyDown(document.activeElement, { key });
}

describe('useArrowFocus', () => {
  it('keeps only the first item in the Tab order to begin with', () => {
    render(<Row />);

    expect(screen.getByRole('button', { name: 'First' })).toHaveAttribute('tabindex', '0');
    expect(screen.getByRole('button', { name: 'Second' })).toHaveAttribute('tabindex', '-1');
    expect(screen.getByRole('button', { name: 'Third' })).toHaveAttribute('tabindex', '-1');
  });

  it('moves with Left and Right, wrapping at the ends', () => {
    render(<Row />);
    act(() => screen.getByRole('button', { name: 'First' }).focus());

    press('ArrowRight');
    expect(screen.getByRole('button', { name: 'Second' })).toHaveFocus();
    press('ArrowRight');
    press('ArrowRight');
    expect(screen.getByRole('button', { name: 'First' })).toHaveFocus();
    press('ArrowLeft');
    expect(screen.getByRole('button', { name: 'Third' })).toHaveFocus();
  });

  it('jumps to the ends with Home and End', () => {
    render(<Row />);
    act(() => screen.getByRole('button', { name: 'Second' }).focus());

    press('End');
    expect(screen.getByRole('button', { name: 'Third' })).toHaveFocus();
    press('Home');
    expect(screen.getByRole('button', { name: 'First' })).toHaveFocus();
  });

  it('moves the Tab stop to the last focused item', () => {
    render(<Row />);
    act(() => screen.getByRole('button', { name: 'First' }).focus());

    press('ArrowRight');

    expect(screen.getByRole('button', { name: 'Second' })).toHaveAttribute('tabindex', '0');
    expect(screen.getByRole('button', { name: 'First' })).toHaveAttribute('tabindex', '-1');
  });
});
