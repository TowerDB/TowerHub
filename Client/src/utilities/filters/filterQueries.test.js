import { describe, expect, it } from 'vitest';
import {
  getInitialValues, isInitial, readValues, toQuery, writeValues,
} from './filterQueries';

const config = {
  search: { initial: '' },
  slot: { initial: 'all' },
  tags: { initial: [] },
};

describe('isInitial', () => {
  it('compares lists by their entries', () => {
    expect(isInitial([], [])).toBe(true);
    expect(isInitial(['a'], ['a'])).toBe(true);
    expect(isInitial(['a'], [])).toBe(false);
    expect(isInitial(['b'], ['a'])).toBe(false);
  });

  it('compares other values by identity', () => {
    expect(isInitial('all', 'all')).toBe(true);
    expect(isInitial('weapon', 'all')).toBe(false);
  });
});

describe('getInitialValues', () => {
  it('returns each filter at its initial value', () => {
    expect(getInitialValues(config)).toEqual({ search: '', slot: 'all', tags: [] });
  });
});

describe('readValues', () => {
  it('falls back to the initial value for a filter the address leaves out', () => {
    expect(readValues(config, new URLSearchParams())).toEqual({
      search: '', slot: 'all', tags: [],
    });
  });

  it('reads a value and every entry of a list', () => {
    const params = new URLSearchParams('slot=weapon&tags=a&tags=b');

    expect(readValues(config, params)).toEqual({ search: '', slot: 'weapon', tags: ['a', 'b'] });
  });

  it('ignores empty entries', () => {
    expect(readValues(config, new URLSearchParams('slot=&tags=')).slot).toBe('all');
    expect(readValues(config, new URLSearchParams('tags=')).tags).toEqual([]);
  });
});

describe('writeValues', () => {
  it('leaves out filters at their initial value', () => {
    const next = writeValues(config, new URLSearchParams('slot=weapon'), getInitialValues(config));

    expect(next.toString()).toBe('');
  });

  it('repeats the key for each entry of a list, replacing what was there', () => {
    const next = writeValues(
      config,
      new URLSearchParams('tags=old'),
      { search: '', slot: 'all', tags: ['a', 'b'] },
    );

    expect(next.getAll('tags')).toEqual(['a', 'b']);
  });

  it('keeps the rest of the address, such as the sort', () => {
    const next = writeValues(
      config,
      new URLSearchParams('sort=name'),
      { search: 'ravah', slot: 'all', tags: [] },
    );

    expect(next.get('sort')).toBe('name');
    expect(next.get('search')).toBe('ravah');
  });
});

describe('toQuery', () => {
  it('writes only the filters, in config order', () => {
    expect(toQuery(config, { search: 'a', slot: 'weapon', tags: ['x'] }))
      .toBe('search=a&slot=weapon&tags=x');
  });

  it('matches for two sets of values that filter alike', () => {
    expect(toQuery(config, { search: '', slot: 'all', tags: [] })).toBe(toQuery(config, {
      search: '', slot: 'all', tags: [],
    }));
    expect(toQuery(config, getInitialValues(config))).toBe('');
  });
});
