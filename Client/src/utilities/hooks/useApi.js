import { useEffect, useState } from 'react';
import useToast from './useToast';

// Basic fetch handler
export default function useApi(path, { errorMessage = 'Something went wrong. Try again later.' } = {}) {
  const showToast = useToast();
  const [result, setResult] = useState({ path: null, data: null, error: null });

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      try {
        const response = await fetch(path, { signal: controller.signal });
        if (!response.ok) {
          throw new Error(`GET ${path} returned ${response.status}`);
        }
        setResult({ path, data: await response.json(), error: null });
      }
      catch (error) {
        if (!controller.signal.aborted) {
          setResult({ path, data: null, error });
          showToast(errorMessage);
        }
      }
    }

    load();
    return () => controller.abort();
  }, [path, errorMessage, showToast]);

  // Until the current path's request settles, any result is from an earlier path.
  if (result.path !== path) {
    return { data: null, error: null, isLoading: true };
  }
  else {
    return { data: result.data, error: result.error, isLoading: false };
  }
}
