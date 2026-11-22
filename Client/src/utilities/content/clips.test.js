import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { getClipEmbedUrl, getClipUrl, parseClipLink } from './clips';

const youTube = { platform: 'YouTube', videoId: 'dQw4w9WgXcQ' };
const twitch = { platform: 'Twitch', videoId: 'PolishedComfortableCaribouPanicBasket-LucY_E_1zpr_Mqcj' };
const medal = { platform: 'Medal', videoId: 'jfm1oWmCxI2a3' };

describe('getClipEmbedUrl', () => {
  it('plays YouTube from the nocookie host, muted when it autoplays', () => {
    expect(getClipEmbedUrl(youTube)).toBe('https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ');
    expect(getClipEmbedUrl(youTube, { isAutoplay: true }))
      .toBe('https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?autoplay=1&mute=1');
  });

  it('names this site as the parent Twitch plays on', () => {
    const url = new URL(getClipEmbedUrl(twitch, { isAutoplay: true }));

    expect(url.origin + url.pathname).toBe('https://clips.twitch.tv/embed');
    expect(Object.fromEntries(url.searchParams)).toEqual({
      clip: twitch.videoId,
      parent: window.location.hostname,
      autoplay: 'true',
      muted: 'true',
    });
  });

  it('plays Medal from its clip player', () => {
    expect(getClipEmbedUrl(medal)).toBe('https://medal.tv/clip/jfm1oWmCxI2a3?autoplay=0&muted=0');
  });
});

describe('getClipUrl', () => {
  it.each([
    [youTube, 'https://www.youtube.com/watch?v=dQw4w9WgXcQ'],
    [twitch, `https://clips.twitch.tv/${twitch.videoId}`],
    [medal, 'https://medal.tv/clips/jfm1oWmCxI2a3'],
  ])('links %o to its own site', (clip, url) => {
    expect(getClipUrl(clip)).toBe(url);
  });
});

// Tests/Fixtures/ClipLinks.json is read by the server's ClipLinksTests too, as parseClipLink must
// agree with ClipLinks.
const clipLinkCases = JSON.parse(
  readFileSync(resolve(import.meta.dirname, '../../../../Tests/Fixtures/ClipLinks.json'), 'utf8'),
);

describe('parseClipLink', () => {
  it.each(clipLinkCases.map(({ link, video }) => [link, video]))('reads %j as %j', (link, video) => {
    expect(parseClipLink(link)).toEqual(video);
  });
});
