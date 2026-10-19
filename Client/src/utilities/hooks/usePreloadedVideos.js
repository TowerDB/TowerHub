import { useEffect, useEffectEvent, useState } from 'react';

// Downloads the videos one at a time, priorityUrl first, so switching between them is instant.
// A failed download maps to the video's own URL so it can still stream.
export default function usePreloadedVideos(urls, priorityUrl) {
  const [result, setResult] = useState({ key: null, playableUrls: {} });
  // Joined so that a new array of the same URLs doesn't restart the downloads.
  const key = urls.join('\n');
  const getPriorityUrl = useEffectEvent(() => priorityUrl);

  useEffect(() => {
    const controller = new AbortController();
    const objectUrls = [];

    async function download(url) {
      try {
        const response = await fetch(url, { signal: controller.signal });
        return response.ok ? await response.blob() : null;
      }
      catch {
        return null;
      }
    }

    async function downloadAll() {
      const queue = key ? key.split('\n') : [];
      const playableUrls = {};

      while (queue.length > 0) {
        const [url] = queue.splice(Math.max(queue.indexOf(getPriorityUrl()), 0), 1);
        const blob = await download(url);
        if (controller.signal.aborted) {
          return;
        }

        if (blob) {
          playableUrls[url] = URL.createObjectURL(blob);
          objectUrls.push(playableUrls[url]);
        }
        else {
          playableUrls[url] = url;
        }
        setResult({ key, playableUrls: { ...playableUrls } });
      }
    }

    downloadAll();
    
    return () => {
      controller.abort();
      objectUrls.forEach((objectUrl) => URL.revokeObjectURL(objectUrl));
    };
  }, [key]);

  // Until the current URLs' first download finishes, any result is from earlier URLs.
  return result.key === key ? result.playableUrls : {};
}
