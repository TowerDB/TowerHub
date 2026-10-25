import { useEffect, useEffectEvent, useState } from 'react';

// Like useApi's key, a new source.key loads the results again from the first page, as when a sort
// that load adds to the query changes.
export function usePagedResults(source, values) {
  const key = source?.key;
  const [range, setRange] = useState({ values, key, first: 1, last: 1 });
  const [loaded, setLoaded] = useState(null);
  const onLoad = useEffectEvent((query, signal) => source.load(query, signal));
  const isEnabled = Boolean(source);
  const pageSize = source?.pageSize;

  // Reset during render rather than in an effect, so old values' results never show with new ones.
  if (isEnabled && (!Object.is(range.values, values) || !Object.is(range.key, key))) {
    setRange({ values, key, first: 1, last: 1 });
  }

  useEffect(() => {
    if (!isEnabled) {
      // We don't need server side filtering for everything
      return undefined;
    }

    const controller = new AbortController();

    async function run() {
      try {
        const query = { ...range.values, page: range.last, pageSize };
        const page = await onLoad(query, controller.signal);
        if (!controller.signal.aborted) {
          setLoaded((current) => ({
            range,
            settled: range,
            items: isNextPage(current?.range, range)
              ? [...current.items, ...page.items]
              : page.items,
            total: page.total,
          }));
        }
      }
      catch {
        if (!controller.signal.aborted) {
          setLoaded((current) => (
            isNextPage(current?.range, range)
              ? { ...current, settled: range }
              : { range, settled: range, items: null, total: null }
          ));
        }
      }
    }

    run();
    return () => controller.abort();
  }, [isEnabled, range, pageSize]);

  // While the next page loads, or after it fails, the pages before it stay.
  const isShown = loaded && (loaded.range === range || isNextPage(loaded.range, range));
  const shown = isShown ? loaded : null;
  const results = shown?.items ?? null;

  return isEnabled
    ? {
        pageSize,
        results,
        total: results ? shown.total : undefined,
        isLoading: loaded?.settled !== range,
        page: results ? shown.range.last : range.last,
        pageCount: results ? Math.ceil(shown.total / pageSize) : 0,
        setPage: (page) => setRange({ ...range, first: page, last: page }),
        loadMore: () => setRange({ ...shown.range, last: shown.range.last + 1 }),
      }
    : null;
}

// Whether the range is the one before it with the next page added, as loadMore asks for.
function isNextPage(previous, range) {
  return Boolean(previous)
    && Object.is(previous.values, range.values)
    && Object.is(previous.key, range.key)
    && previous.first === range.first
    && previous.last === range.last - 1;
}
