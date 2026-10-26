import { useCallback, useState } from 'react';
import { useDebouncedValue } from './useDebouncedValue';
import { usePagedResults } from './usePagedResults';

const debounceDelay = 250;

export function useFilters(config, source) {
  const [inputValues, setInputValues] = useState(() => getInitialValues(config));
  const values = useDebouncedValue(inputValues, debounceDelay);
  const pages = usePagedResults(source, values);
  const isFiltered = Object.entries(config).some(
    ([key, filter]) => !isInitial(values[key], filter.initial),
  );

  const setValue = useCallback((key, value) => {
    // A new values object sends lists back to their first page, so keep the old one for no change.
    setInputValues((current) => (
      Object.is(current[key], value) ? current : { ...current, [key]: value }
    ));
  }, []);

  function reset() {
    setInputValues(getInitialValues(config));
  }

  // The props a filter input takes: its value, an onChange that's called with the new value, and
  // whether the value narrows the results.
  function bind(key) {
    return {
      value: inputValues[key],
      onChange: (value) => setValue(key, value),
      isActive: !isInitial(inputValues[key], config[key].initial),
    };
  }

  function apply(items) {
    const tests = Object.entries(config).filter(([, filter]) => filter.match);

    return items.filter((item) => tests.every(([key, filter]) => filter.match(item, values[key])));
  }

  return { values, isFiltered, setValue, reset, bind, apply, pages };
}

// A list is back to its initial value when it has the same entries, such as an emptied selection.
function isInitial(value, initial) {
  return Array.isArray(value) && Array.isArray(initial)
    ? value.length === initial.length
    && value.every((entry, index) => Object.is(entry, initial[index]))
    : Object.is(value, initial);
}

function getInitialValues(config) {
  return Object.fromEntries(Object.entries(config).map(([key, filter]) => [key, filter.initial]));
}
