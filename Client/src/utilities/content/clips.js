// How each platform plays and links a clip, by the API's ClipPlatform. The server's ClipLinks reads
// the same platforms from a link, so a new platform changes both, and frame-src in Program.cs. The
// API only lets letters, numbers, - and _ through in a video's id.

// Must match ClipRequest on the server.
export const clipTitleLength = { min: 3, max: 50 };

const platforms = {
  YouTube: {
    // The nocookie host sets no cookies until the viewer plays the video.
    getEmbedUrl: (videoId, isAutoplay) => (
      `https://www.youtube-nocookie.com/embed/${videoId}${isAutoplay ? '?autoplay=1&mute=1' : ''}`
    ),
    getUrl: (videoId) => `https://www.youtube.com/watch?v=${videoId}`,
  },
  Twitch: {
    // Twitch only plays on the domains `parent` names.
    getEmbedUrl: (videoId, isAutoplay) => `https://clips.twitch.tv/embed?${new URLSearchParams({
      clip: videoId,
      parent: window.location.hostname,
      autoplay: String(isAutoplay),
      muted: String(isAutoplay),
    })}`,
    getUrl: (videoId) => `https://clips.twitch.tv/${videoId}`,
  },
  Medal: {
    getEmbedUrl: (videoId, isAutoplay) => (
      `https://medal.tv/clip/${videoId}?autoplay=${isAutoplay ? 1 : 0}&muted=${isAutoplay ? 1 : 0}`
    ),
    getUrl: (videoId) => `https://medal.tv/clips/${videoId}`,
  },
};

// The clip's player. Browsers only autoplay muted video, so a clip that autoplays starts muted.
export function getClipEmbedUrl({ platform, videoId }, { isAutoplay = false } = {}) {
  return platforms[platform].getEmbedUrl(videoId, isAutoplay);
}

// The clip on its platform's own site.
export function getClipUrl({ platform, videoId }) {
  return platforms[platform].getUrl(videoId);
}

const youTubeHosts = ['youtube.com', 'www.youtube.com', 'm.youtube.com', 'www.youtube-nocookie.com'];
const twitchHosts = ['twitch.tv', 'www.twitch.tv', 'm.twitch.tv'];
const medalHosts = ['medal.tv', 'www.medal.tv'];
const youTubeId = /^[A-Za-z0-9_-]{11}$/;
const slug = /^[A-Za-z0-9_-]{1,100}$/;

// Which clip a YouTube, Twitch or Medal link is, as { platform, videoId }, or null for anything
// else. The server's ClipLinks decides what's accepted and is the one that counts: this only lets
// the form say so before it asks, so keep the two the same.
// parseClipLink('https://youtu.be/dQw4w9WgXcQ') -> { platform: 'YouTube', videoId: 'dQw4w9WgXcQ' }
export function parseClipLink(text) {
  let url;
  try {
    url = new URL(text.trim());
  }
  catch {
    return null;
  }

  const host = url.hostname.toLowerCase();
  const path = url.pathname.split('/').filter(Boolean);
  const video = url.protocol === 'https:' || url.protocol === 'http:'
    ? findVideo(host, path, url.searchParams)
    : null;

  return video && (video.platform === 'YouTube' ? youTubeId : slug).test(video.videoId) ? video : null;
}

// A repeated parameter is joined with commas, as the server's ParseQuery does, so it never passes
// for an id.
function getQueryValue(query, name) {
  return query.getAll(name).join(',');
}

function findVideo(host, path, query) {
  const isTwitchClip = host === 'clips.twitch.tv';
  // The id after clip or clips, as in medal.tv/games/{game}/clips/{id}/{share code}. A game's name
  // comes after games, so a game called clips isn't taken for one.
  const medalIndex = path.findIndex((segment, index) => (
    ['clip', 'clips'].includes(segment) && index < path.length - 1 && path[index - 1] !== 'games'
  ));

  // I hate this but it's fine I guess
  return host === 'youtu.be' && path.length === 1
    ? { platform: 'YouTube', videoId: path[0] }
    : youTubeHosts.includes(host) && path.length === 1 && path[0] === 'watch' && query.has('v')
      ? { platform: 'YouTube', videoId: getQueryValue(query, 'v') }
      : youTubeHosts.includes(host) && path.length === 2 && ['shorts', 'live', 'embed'].includes(path[0])
        ? { platform: 'YouTube', videoId: path[1] }
        : isTwitchClip && path.length === 1 && path[0] === 'embed' && query.has('clip')
          ? { platform: 'Twitch', videoId: getQueryValue(query, 'clip') }
          : isTwitchClip && path.length === 1 && path[0] !== 'embed'
            ? { platform: 'Twitch', videoId: path[0] }
            : twitchHosts.includes(host) && path.length >= 2 && path[path.length - 2] === 'clip'
              ? { platform: 'Twitch', videoId: path[path.length - 1] }
              : medalHosts.includes(host) && medalIndex >= 0
                ? { platform: 'Medal', videoId: path[medalIndex + 1] }
                : null;
}
