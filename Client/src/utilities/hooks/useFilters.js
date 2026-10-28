import { useCallback, useEffect, useEffectEvent, useState } from 'react';
import { useSearchParams } from 'react-router';
import {
  getInitialValues, isInitial, readValues, toQuery, writeValues,
} from '../filters/filterQueries';
import { useDebouncedValue } from './useDebouncedValue';
import { usePagedResults } from './usePagedResults';

const debounceDelay = 250;

// Each filter is kept in the address (see filterQueries), so a link opens the list filtered.
export function useFilters(config, source) {
  const [searchParams, setSearchParams] = useSearchParams();
  const address = toQuery(config, readValues(config, searchParams));
  const [inputs, setInputs] = useState(() => (
    { address, values: readValues(config, searchParams) }
  ));
  const values = useDebouncedValue(inputs.values, debounceDelay);
  const pages = usePagedResults(source, values);
  const isFiltered = Object.entries(config).some(
    ([key, filter]) => !isInitial(values[key], filter.initial),
  );

  // A link or Back changed the filters in the address, so the inputs take them up. When it only
  // caught up with the inputs settling, they stay, keeping anything typed since. Reset during
  // render, like usePagedResults.
  if (address !== inputs.address) {
    const isSettled = address === toQuery(config, values);
    setInputs({ address, values: isSettled ? inputs.values : readValues(config, searchParams) });
  }

  // Replaced, so Back leaves the list rather than stepping through each filter tried.
  const onSettle = useEffectEvent((settled) => {
    if (toQuery(config, settled) !== address) {
      setSearchParams((current) => writeValues(config, current, settled), { replace: true });
    }
  });

  useEffect(() => {
    onSettle(values);
  }, [values]);

  const setValue = useCallback((key, value) => {
    // A new values object sends lists back to their first page, so keep the old one for no change.
    setInputs((current) => (
      Object.is(current.values[key], value)
        ? current
        : { ...current, values: { ...current.values, [key]: value } }
    ));
  }, []);

  function reset() {
    setInputs((current) => ({ ...current, values: getInitialValues(config) }));
  }

  // The props a filter input takes: its value, an onChange that's called with the new value, and
  // whether the value narrows the results.
  function bind(key) {
    const value = inputs.values[key];

    return {
      value,
      onChange: (value) => setValue(key, value),
      isActive: !isInitial(value, config[key].initial),
    };
  }

  function apply(items) {
    const tests = Object.entries(config).filter(([, filter]) => filter.match);

    return items.filter((item) => tests.every(([key, filter]) => filter.match(item, values[key])));
  }

  return { values, isFiltered, setValue, reset, bind, apply, pages };
}
