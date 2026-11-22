// Shows dates in the reader's time zone, so every helper here works with local dates, not UTC.
// formatDate('2026-09-21T14:00:00Z') -> 'Sep 21, 2026' (en-US)
export function formatDate(value) {
  const date = parse(value);
  return date ? date.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }) : '';
}

// Like formatDate, without the year, for recent items where it's understood.
// formatShortDate('2026-09-21T14:00:00Z') -> 'Sep 21' (en-US)
export function formatShortDate(value) {
  const date = parse(value);
  return date ? date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : '';
}

// The local day and time, for a moment that falls on a different day across time zones.
// formatDateTime('2026-11-23T00:00:00Z') -> 'Sun, Nov 22, 7:00 PM' (en-US, New York)
export function formatDateTime(value) {
  const date = parse(value);
  return date
    ? date.toLocaleString(undefined, { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })
    : '';
}

// Like formatDate, but all numbers, for where a short date fits better.
// formatNumericDate('2026-10-24T14:00:00Z') -> '10/24/2026' (en-US)
export function formatNumericDate(value) {
  const date = parse(value);
  return date ? date.toLocaleDateString(undefined, { year: 'numeric', month: 'numeric', day: 'numeric' }) : '';
}

// Formats a bare day, such as a patch's date. new Date reads a bare day as UTC midnight, which is
// the previous day west of UTC, so the day is built from its parts as a local date.
// formatDay('2026-09-21') -> 'Sep 21, 2026' (en-US); formatDay('soon') -> ''
export function formatDay(value) {
  const [year, month, day] = String(value ?? '').split('-').map(Number);
  return formatDate(new Date(year, month - 1, day));
}

// Returns the local date as YYYY-MM-DD, for a <time> element's dateTime. toISOString returns the
// UTC date instead, which can be a day off from the one formatDate shows.
// toIsoDate(new Date(2026, 8, 21)) -> '2026-09-21'
export function toIsoDate(value) {
  const date = parse(value);
  if (!date) {
    return undefined;
  }

  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

function parse(value) {
  const date = value ? new Date(value) : null;
  return date && !Number.isNaN(date.getTime()) ? date : null;
}
