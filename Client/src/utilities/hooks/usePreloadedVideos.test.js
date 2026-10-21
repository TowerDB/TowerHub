import { renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { usePreloadedVideos } from './usePreloadedVideos';

const urls = ['crown.mp4', 'ability.mp4', 'weapon.mp4'];

describe('usePreloadedVideos', () => {
  beforeEach(() => {
    let objectUrlCount = 0;
    vi.spyOn(URL, 'createObjectURL').mockImplementation(() => `blob:${++objectUrlCount}`);
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('downloads the priority video first, then the rest in order', async () => {
    vi.stubGlobal('fetch', vi.fn(() => Promise.resolve(new Response('video'))));
    const { result } = renderHook(() => usePreloadedVideos(urls, 'ability.mp4'));

    await waitFor(() => expect(result.current).toEqual({
      'ability.mp4': 'blob:1',
      'crown.mp4': 'blob:2',
      'weapon.mp4': 'blob:3',
    }));
    expect(fetch.mock.calls.map(([url]) => url)).toEqual(['ability.mp4', 'crown.mp4', 'weapon.mp4']);
  });

  it('downloads a newly chosen video as soon as the current download finishes', async () => {
    const finishDownload = {};
    vi.stubGlobal('fetch', vi.fn((url) => new Promise((resolve) => {
      finishDownload[url] = () => resolve(new Response('video'));
    })));
    const { rerender } = renderHook(({ priorityUrl }) => usePreloadedVideos(urls, priorityUrl), {
      initialProps: { priorityUrl: 'crown.mp4' },
    });

    rerender({ priorityUrl: 'weapon.mp4' });
    expect(fetch).toHaveBeenCalledTimes(1);
    finishDownload['crown.mp4']();

    await waitFor(() => expect(fetch).toHaveBeenCalledTimes(2));
    expect(fetch).toHaveBeenLastCalledWith('weapon.mp4', expect.anything());
  });

  it('falls back to a video\'s own URL when it can\'t be downloaded', async () => {
    vi.stubGlobal('fetch', vi.fn((url) => (
      url === 'crown.mp4'
        ? Promise.resolve(new Response(null, { status: 404 }))
        : Promise.reject(new TypeError('Failed to fetch'))
    )));
    const { result } = renderHook(() => usePreloadedVideos(['crown.mp4', 'weapon.mp4']));

    await waitFor(() => expect(result.current).toEqual({
      'crown.mp4': 'crown.mp4',
      'weapon.mp4': 'weapon.mp4',
    }));
  });

  it('frees its downloads when unmounted', async () => {
    vi.stubGlobal('fetch', vi.fn(() => Promise.resolve(new Response('video'))));
    const { result, unmount } = renderHook(() => usePreloadedVideos(urls));
    await waitFor(() => expect(Object.keys(result.current)).toHaveLength(3));

    unmount();

    expect(URL.revokeObjectURL.mock.calls.map(([url]) => url)).toEqual(['blob:1', 'blob:2', 'blob:3']);
  });
});
