import { describe, expect, it } from 'vitest';
import { getHeadingError, joinSections, splitSections } from './guideSections';

const titles = ['Overview', 'Counters'];

function sections(overview, counters) {
  return [
    { heading: 'Overview', text: overview },
    { heading: 'Counters', text: counters },
  ];
}

describe('joinSections', () => {
  it('puts each section under its title', () => {
    expect(joinSections(sections('Play safe.', 'Stay back.')))
      .toBe('## Overview\n\nPlay safe.\n\n## Counters\n\nStay back.');
  });

  it('leaves out an empty section, heading and all', () => {
    expect(joinSections(sections('Play safe.', ''))).toBe('## Overview\n\nPlay safe.');
  });

  it('is empty when every section is', () => {
    expect(joinSections(sections('', ''))).toBe('');
  });

  it('gives a section with no heading as it is, being the whole body', () => {
    expect(joinSections([{ text: '## Mine\n\nPlay safe.' }])).toBe('## Mine\n\nPlay safe.');
  });
});

describe('splitSections', () => {
  it('gets back what was joined, with its own smaller headings and blank lines', () => {
    const overview = 'Play safe.\n\n### Early on\n\nFarm.';

    expect(splitSections(joinSections(sections(overview, '')), titles))
      .toEqual({ Overview: overview, Counters: '' });
  });

  it('gives an empty body empty sections', () => {
    expect(splitSections('', titles)).toEqual({ Overview: '', Counters: '' });
  });

  it.each([
    ['text before the first section', 'Hello\n\n## Overview\n\nPlay safe.'],
    ['a heading the template doesn\'t have', '## Overview\n\nPlay safe.\n\n## Opening\n\nFarm.'],
    ['a section twice', '## Overview\n\nOne.\n\n## Overview\n\nTwo.'],
    ['a top-level heading', '## Overview\n\n# Title\n\nPlay safe.'],
    ['no sections at all', 'Just some text.'],
  ])('won\'t fit %s', (label, body) => {
    expect(splitSections(body, titles)).toBeNull();
  });
});

describe('getHeadingError', () => {
  it.each(['# Mine', '## Mine', 'Text\n## Mine', '   ## Mine'])('refuses the heading in "%s"', (text) => {
    expect(getHeadingError(text)).toMatch('###');
  });

  it.each(['### Mine', '#hashtag', 'A line with ## in it'])('allows "%s"', (text) => {
    expect(getHeadingError(text)).toBe('');
  });
});
