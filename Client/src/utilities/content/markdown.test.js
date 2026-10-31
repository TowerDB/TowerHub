import { describe, expect, it } from 'vitest';
import { stripMarkdown } from './markdown';

describe('stripMarkdown', () => {
  it.each([
    ['emphasis', '**Stay** _hidden_', 'Stay hidden'],
    ['a heading', '## The plan', 'The plan'],
    ['a bulleted list', '- Strike\n- Run', 'Strike Run'],
    ['a numbered list', '1. Strike\n2. Run', 'Strike Run'],
    ['a quote', '> Stay low', 'Stay low'],
    ['a rule', 'Strike\n\n---\n\nRun', 'Strike Run'],
    ['a table', '| Slot | Item |\n| --- | --- |\n| Crown | Vanish |', 'Slot Item Crown Vanish'],
    ['code', 'Press `Q`', 'Press Q'],
    ['struck-out text', 'Run ~~away~~', 'Run away'],
    ['a link', 'Use [smoke](/items/smoke)', 'Use smoke'],
    ['an image', '![Rotation](https://example.com/shot.png)', 'Rotation'],
    ['an embed', 'Use @item:ringblade with @build:shadow-hunter', 'Use ringblade with shadow-hunter'],
  ])('reduces %s to its text', (label, markdown, text) => {
    expect(stripMarkdown(markdown)).toBe(text);
  });

  it('keeps a lone ~, which players use for "about"', () => {
    expect(stripMarkdown('Stay over ~50% health')).toBe('Stay over ~50% health');
  });
});
