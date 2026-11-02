import { describe, expect, it } from 'vitest';
import { findHeadings } from './headings';

describe('findHeadings', () => {
  it('lists ## headings with their line ids', () => {
    expect(findHeadings('intro\n\n## Build\n\n### Detail\n\n## **Tips**')).toEqual([
      { id: 'heading-3', title: 'Build' },
      { id: 'heading-7', title: 'Tips' },
    ]);
  });

  it('skips headings inside code fences', () => {
    expect(findHeadings('```\n## Not one\n```\n## Real')).toEqual([{ id: 'heading-4', title: 'Real' }]);
  });
});
