import { describe, expect, it } from 'vitest';
import { applyFormat, formats } from './formatting';

function selecting(start, end) {
  return { selectionStart: start, selectionEnd: end };
}

describe('applyFormat', () => {
  it('wraps the selection and keeps it selected', () => {
    const result = applyFormat('Use Ringblade now', selecting(4, 13), formats.bold);

    expect(result).toEqual({
      text: 'Use **Ringblade** now',
      selectionStart: 6,
      selectionEnd: 15,
    });
  });

  it('writes a placeholder, selected, when nothing is selected', () => {
    const result = applyFormat('', selecting(0, 0), formats.italic);

    expect(result).toEqual({ text: '*italic*', selectionStart: 1, selectionEnd: 7 });
  });

  it('adds to the end when there is no input', () => {
    const result = applyFormat('Hi ', undefined, formats.bold);

    expect(result.text).toBe('Hi **bold**');
  });

  it('prefixes every selected line', () => {
    const result = applyFormat('a\nb\nc', selecting(0, 3), formats.bullets);

    expect(result.text).toBe('- a\n- b\nc');
  });

  it('prefixes the line of the cursor', () => {
    const result = applyFormat('one\ntwo', selecting(5, 5), formats.quote);

    expect(result.text).toBe('one\n> two');
  });

  it('sets a block off with blank lines', () => {
    const result = applyFormat('Before\nAfter', selecting(6, 7), formats.rule);

    expect(result.text).toBe('Before\n\n---\n\nAfter');
    expect(result.selectionStart).toBe(11);
  });

  it('selects the address in a video block', () => {
    const result = applyFormat('', selecting(0, 0), formats.video);

    expect(result.text.slice(result.selectionStart, result.selectionEnd))
      .toBe('https://www.youtube.com/watch?v=dQw4w9WgXcQ');
  });
});
