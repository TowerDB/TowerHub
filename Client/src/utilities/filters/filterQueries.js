// Filters are kept in the address under their key, left out at their initial value. A filter
// holding a list repeats its key for each entry.

// A list is back to its initial value when it has the same entries, such as an emptied selection.
export function isInitial(value, initial) {
  return Array.isArray(value) && Array.isArray(initial)
    ? value.length === initial.length
    && value.every((entry, index) => Object.is(entry, initial[index]))
    : Object.is(value, initial);
}

export function getInitialValues(config) {
  return Object.fromEntries(Object.entries(config).map(([key, filter]) => [key, filter.initial]));
}

// Each filter's value in the address, or its initial value where the address leaves it out.
export function readValues(config, searchParams) {
  return Object.fromEntries(Object.entries(config).map(([key, filter]) => {
    const entries = searchParams.getAll(key).filter((entry) => entry !== '');
    const value = Array.isArray(filter.initial) ? entries : entries[0];
    return [key, entries.length > 0 ? value : filter.initial];
  }));
}

// The address with the values in place of the filters it had, keeping the rest, such as the sort.
export function writeValues(config, searchParams, values) {
  const next = new URLSearchParams(searchParams);
  Object.entries(config).forEach(([key, filter]) => {
    const entries = [values[key]].flat().filter((entry) => (entry ?? '') !== '').map(String);
    if (isInitial(values[key], filter.initial) || entries.length === 0) {
      next.delete(key);
    }
    else if (Array.isArray(filter.initial)) {
      next.delete(key);
      entries.forEach((entry) => next.append(key, entry));
    }
    else {
      next.set(key, entries[0]);
    }
  });

  return next;
}

// Only the filters' part of an address, in one order, so two addresses that filter alike match.
export function toQuery(config, values) {
  return writeValues(config, new URLSearchParams(), values).toString();
}
