const videoId = /^[\w-]{11}$/;

const hosts = new Set(['youtube.com', 'www.youtube.com', 'm.youtube.com', 'youtu.be']);

// The video's id from a YouTube address (watch, share, embed, shorts or live), or null.
export function getYouTubeId(text) {
  let url;
  try {
    url = new URL(text.trim());
  }
  catch {
    return null;
  }

  const [kind, id] = url.pathname.split('/').filter(Boolean);
  const candidate = url.hostname === 'youtu.be'
    ? kind
    : url.pathname === '/watch'
      ? url.searchParams.get('v')
      : ['embed', 'shorts', 'live'].includes(kind) ? id : null;

  return url.protocol === 'https:' && hosts.has(url.hostname) && videoId.test(candidate ?? '')
    ? candidate
    : null;
}
