import { describe, expect, it } from 'vitest';
import { findUnresolvedLinks, isInternalHref, resolveLink } from './links';

describe('resolveLink', () => {
  it.each([
    ['/eternals', '/eternals'],
    ['/eternals/ravah?tab=lore#items', '/eternals/ravah?tab=lore#items'],
    ['#anchor', '#anchor'],
    ['   /eternals   ', '/eternals'],
    ['https://www.arkheron.com/en_US/news', 'https://www.arkheron.com/en_US/news'],
    ['http://example.com', 'http://example.com/'],
    ['mailto:hi@example.com', 'mailto:hi@example.com'],
    // A web address with no protocol.
    ['www.arkheron.com', 'https://www.arkheron.com/'],
    ['arkheron.com', 'https://arkheron.com/'],
    ['arkheron.com/en_US/news?page=2', 'https://arkheron.com/en_US/news?page=2'],
    ['ARKHERON.COM:8080', 'https://arkheron.com:8080/'],
    // Has no dot before its first slash, so it's no web address.
    ['eternals/ravah', ''],
    ['localhost', ''],
    // Starts like a path on this site, but leads to another one.
    ['//evil.example.com', ''],
    ['/\\evil.example.com', ''],
    // How Markdown hands over the one above.
    ['/%5Cevil.example.com', ''],
    ['javascript:alert(1)', ''],
    ['data:text/html,<script>alert(1)</script>', ''],
    ['vbscript:msgbox', ''],
    ['not a url at all', ''],
    ['', ''],
  ])('resolves %j to %j', (url, expected) => {
    expect(resolveLink(url)).toBe(expected);
  });

  it('treats a missing url as unusable rather than throwing', () => {
    expect([resolveLink(null), resolveLink(undefined), resolveLink()]).toEqual(['', '', '']);
  });
});

describe('isInternalHref', () => {
  it('recognizes paths on this site and anchors only', () => {
    expect(isInternalHref('/eternals')).toBe(true);
    expect(isInternalHref('#section')).toBe(true);
    expect(isInternalHref('https://example.com/')).toBe(false);
    expect(isInternalHref('')).toBe(false);
  });
});

describe('findUnresolvedLinks', () => {
  it('lists each refused link once', () => {
    const markdown = 'Good [a](/eternals) and [b](https://example.com/) then [c](javascript:x) '
      + 'and [d](javascript:x) and [e](//evil.example.com)';

    expect(findUnresolvedLinks(markdown)).toEqual(['javascript:x', '//evil.example.com']);
  });

  it('lists an image that isn\'t a web address, which shows only its caption', () => {
    const markdown = '![Here](/images/map.webp) ![Elsewhere](https://example.com/shot.png) '
      + '![Mail](mailto:hi@example.com)';

    expect(findUnresolvedLinks(markdown)).toEqual(['mailto:hi@example.com']);
  });

  it('lists nothing when every link works', () => {
    expect(findUnresolvedLinks('All [fine](/eternals) here.')).toEqual([]);
    expect(findUnresolvedLinks('')).toEqual([]);
    expect(findUnresolvedLinks(null)).toEqual([]);
  });
});
