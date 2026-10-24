import { useCallback, useEffect, useEffectEvent, useState } from 'react';

// Marks the result before any request has settled, so the first load counts as loading.
const unloaded = Symbol('unloaded');

// Reads with load(signal), and reads again whenever key changes. Until the request for the current
// key settles, data is null and isLoading is true. A failure has already shown its toast, so error
// is only for telling failures apart, such as a 404. setData replaces what was loaded, such as with
// what a save returned.
export function useApi(load, key) {
  const [result, setResult] = useState({ key: unloaded, data: null, error: null });
  const onLoad = useEffectEvent(load);

  useEffect(() => {
    const controller = new AbortController();

    async function run() {
      try {
        setResult({ key, data: await onLoad(controller.signal), error: null });
      }
      catch (error) {
        if (!controller.signal.aborted) {
          setResult({ key, data: null, error });
        }
      }
    }

    run();
    return () => controller.abort();
  }, [key]);

  const setData = useCallback((data) => setResult({ key, data, error: null }), [key]);
  // Any result for another key is from an earlier request.
  const isLoading = result.key !== key;

  return {
    data: isLoading ? null : result.data,
    error: isLoading ? null : result.error,
    isLoading,
    setData,
  };
}
