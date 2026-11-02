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
    [
      'text before the first section',
      'Hello\n\n## Counters\n\nStay back.',
      { Overview: 'Hello', Counters: 'Stay back.' },
    ],
    [
      'a heading the template doesn\'t have, in the section before it',
      '## Overview\n\nPlay safe.\n\n## Opening\n\nFarm.\n\n## Counters\n\nStay back.',
      { Overview: 'Play safe.\n\n## Opening\n\nFarm.', Counters: 'Stay back.' },
    ],
    [
      'a removed last section, in the one before it',
      '## Overview\n\nPlay safe.\n\n## Counters\n\nStay back.\n\n## Opening\n\nFarm.',
      { Overview: 'Play safe.', Counters: 'Stay back.\n\n## Opening\n\nFarm.' },
    ],
    [
      'a section twice, in the first',
      '## Overview\n\nOne.\n\n## Overview\n\nTwo.',
      { Overview: 'One.\n\n## Overview\n\nTwo.', Counters: '' },
    ],
    [
      'a top-level heading',
      '## Overview\n\n# Title\n\nPlay safe.',
      { Overview: '# Title\n\nPlay safe.', Counters: '' },
    ],
    [
      'no sections at all, in the first',
      'Just some text.',
      { Overview: 'Just some text.', Counters: '' },
    ],
  ])('keeps %s', (label, body, expected) => {
    expect(splitSections(body, titles)).toEqual(expected);
  });

  it('has nothing to split a body into without titles', () => {
    expect(splitSections('Just some text.', [])).toBeNull();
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
