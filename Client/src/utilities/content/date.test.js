import { describe, expect, it } from 'vitest';
import { formatDate, formatDateTime, formatDay, formatNumericDate, formatShortDate, toIsoDate } from './date';

describe('formatDate', () => {
  it('shows the reader\'s local date', () => {
    const local = new Date(2026, 9, 1, 23, 30);

    expect(formatDate(local.toISOString())).toBe(
      local.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }),
    );
  });

  it('shows nothing for a missing or invalid date', () => {
    expect(formatDate(null)).toBe('');
    expect(formatDate('not a date')).toBe('');
  });
});

describe('formatShortDate', () => {
  it('shows the local month and day, without the year', () => {
    const local = new Date(2026, 9, 24, 12);

    expect(formatShortDate(local.toISOString())).toBe(
      local.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
    );
  });

  it('shows nothing for a missing or invalid date', () => {
    expect(formatShortDate(null)).toBe('');
    expect(formatShortDate('not a date')).toBe('');
  });
});

describe('formatDateTime', () => {
  it('shows the local day and time', () => {
    const local = new Date(2026, 10, 22, 19, 0);

    expect(formatDateTime(local.toISOString())).toBe(local.toLocaleString(undefined, {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    }));
  });

  it('shows nothing for a missing or invalid date', () => {
    expect(formatDateTime(null)).toBe('');
    expect(formatDateTime('not a date')).toBe('');
  });
});

describe('formatNumericDate', () => {
  it('shows the local date in numbers', () => {
    const local = new Date(2026, 9, 24, 12);

    expect(formatNumericDate(local.toISOString())).toBe(
      local.toLocaleDateString(undefined, { year: 'numeric', month: 'numeric', day: 'numeric' }),
    );
  });

  it('shows nothing for a missing or invalid date', () => {
    expect(formatNumericDate(null)).toBe('');
    expect(formatNumericDate('not a date')).toBe('');
  });
});

describe('formatDay', () => {
  it('shows the same day for every reader, though new Date would read it as UTC', () => {
    expect(formatDay('2026-09-21')).toBe(formatDate(new Date(2026, 8, 21)));
  });

  it('shows nothing for a missing or invalid day', () => {
    expect(formatDay(null)).toBe('');
    expect(formatDay('not a day')).toBe('');
  });
});

describe('toIsoDate', () => {
  it('gives the local date, which toISOString wouldn\'t near midnight', () => {
    expect(toIsoDate(new Date(2026, 9, 1, 23, 30).toISOString())).toBe('2026-10-01');
    expect(toIsoDate(new Date(2026, 9, 1, 0, 30).toISOString())).toBe('2026-10-01');
  });

  it('gives nothing for a missing or invalid date', () => {
    expect(toIsoDate(undefined)).toBeUndefined();
    expect(toIsoDate('not a date')).toBeUndefined();
  });
});
