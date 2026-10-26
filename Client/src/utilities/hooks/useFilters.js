import { useCallback, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';
import { useDebouncedValue } from './useDebouncedValue';
import { usePagedResults } from './usePagedResults';

const debounceDelay = 250;

export function useFilters(config, source) {
  const [searchParams, setSearchParams] = useSearchParams();
  const [inputValues, setInputValues] = useState(() => getInitialValues(config));
  const currentValues = useMemo(
    () => getCurrentValues(config, inputValues, searchParams),
    [config, inputValues, searchParams],
  );
  const values = useDebouncedValue(currentValues, debounceDelay);
  const pages = usePagedResults(source, values);
  const isFiltered = Object.entries(config).some(
    ([key, filter]) => !isInitial(values[key], filter.initial),
  );

  const setValue = useCallback((key, value) => {
    const filter = config[key];
    if (filter.searchParam) {
      const currentValue = searchParams.get(filter.searchParam) ?? filter.initial;
      if (Object.is(currentValue, value)) {
        return;
      }

      setSearchParams((current) => {
        const next = new URLSearchParams(current);
        if (Object.is(value, filter.initial) || value == null || value === '') {
          next.delete(filter.searchParam);
        }
        else {
          next.set(filter.searchParam, String(value));
        }

        return next;
      }, { replace: true });
      return;
    }

    // A new values object sends lists back to their first page, so keep the old one for no change.
    setInputValues((current) => (
      Object.is(current[key], value) ? current : { ...current, [key]: value }
    ));
  }, [config, searchParams, setSearchParams]);

  function reset() {
    setInputValues(getInitialValues(config));
    const searchParamFilters = Object.values(config).filter((filter) => filter.searchParam);
    if (searchParamFilters.length > 0) {
      setSearchParams((current) => {
        const next = new URLSearchParams(current);
        searchParamFilters.forEach((filter) => next.delete(filter.searchParam));
        return next;
      }, { replace: true });
    }
  }

  // The props a filter input takes: its value, an onChange that's called with the new value, and
  // whether the value narrows the results.
  function bind(key) {
    const filter = config[key];
    const value = filter.searchParam
      ? searchParams.get(filter.searchParam) ?? filter.initial
      : inputValues[key];

    return {
      value,
      onChange: (value) => setValue(key, value),
      isActive: !isInitial(value, filter.initial),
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

function getCurrentValues(config, inputValues, searchParams) {
  return Object.fromEntries(
    Object.entries(config).map(([key, filter]) => [
      key,
      filter.searchParam
        ? searchParams.get(filter.searchParam) ?? filter.initial
        : inputValues[key],
    ]),
  );
}
