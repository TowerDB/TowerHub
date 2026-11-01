import { describe, expect, it } from 'vitest';
import { getGuideThumbnail, guideThumbnails } from './guideThumbnails';

describe('guideThumbnails', () => {
  it('offers the artwork, every eternal card and the map floors', () => {
    const groups = Object.groupBy(guideThumbnails, ({ group }) => group);

    expect(groups.General).toBeUndefined();
    expect(groups.Artwork.map(({ key }) => key)).toEqual(expect.arrayContaining([
      'fallback',
      'tower-background',
      'keyart-main',
    ]));
    expect(groups.Eternals.length).toBeGreaterThan(0);
    expect(groups.Artwork.map(({ key }) => key)).toContain('artwork/concept-art-5');
    expect(groups.Artwork.map(({ key }) => key)).not.toContain('artwork/hero');
    expect(groups.Artwork.map(({ key }) => key)).not.toContain('artwork/keyart-main');
    expect(groups.Gameplay.map(({ key }) => key)).toEqual([1, 2, 3, 4].map((n) => `artwork/gameplay-${n}`));
    expect(groups.Maps.map(({ key }) => key)).toContain('map/floor-1');
  });

  it('keeps each group together, so the picker shows one heading for it', () => {
    const headings = guideThumbnails.filter((thumbnail, index, all) => (
      thumbnail.group !== all[index - 1]?.group
    ));

    expect(headings.map(({ group }) => group)).toEqual(['Eternals', 'Artwork', 'Gameplay', 'Maps']);
  });

  it('gives each image its own key, in the shape the API accepts', () => {
    const keys = guideThumbnails.map(({ key }) => key);

    expect(new Set(keys).size).toBe(keys.length);
    keys.forEach((key) => {
      expect(key).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*(\/[a-z0-9]+(-[a-z0-9]+)*)?$/);
    });
  });
});

describe('getGuideThumbnail', () => {
  it('shows the fallback when there is no thumbnail or the key is unknown', () => {
    const fallback = getGuideThumbnail('fallback');

    expect(getGuideThumbnail(null)).toBe(fallback);
    expect(getGuideThumbnail('map/gone')).toBe(fallback);
  });

  it('finds the image of a key', () => {
    expect(getGuideThumbnail('artwork/concept-art-5')).not.toBe(getGuideThumbnail('fallback'));
  });
});
