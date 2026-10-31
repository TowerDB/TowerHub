import { describe, expect, it } from 'vitest';
import { describeBuild } from './builds';

describe('describeBuild', () => {
  it('reads a summary\'s Markdown as the text it shows', () => {
    const summary = '## The plan\n\n**Stay** hidden, then use @item:ringblade.\n\n- Strike first';

    expect(describeBuild({ summary })).toBe('The plan Stay hidden, then use ringblade. Strike first');
  });

  it('cuts a long summary short', () => {
    const description = describeBuild({ summary: 'word '.repeat(100) });

    expect(description).toHaveLength(160);
    expect(description.endsWith('word…')).toBe(true);
  });
});
