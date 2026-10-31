// Markdown may link to a page on this site, or out to any http, https or mailto address.
// resolveLink returns a router path for a link on this site, a full URL for one elsewhere, or ''
// for anything else, which renders as plain text. It's the one check every link and image in a
// guide passes through.
const safeExternalProtocols = new Set(['http:', 'https:', 'mailto:']);

// A web address written without its protocol, which gets https. A path with no dot before its
// first slash, such as eternals/ravah, isn't one.
const bareWebAddress = /^(?:[a-z0-9-]+\.)+[a-z]{2,}(?:[/?#:]|$)/i;

export function resolveLink(url) {
  const raw = (url ?? '').trim();

  if (raw.startsWith('#')) {
    return raw;
  }
  else if (raw.startsWith('/')) {
    if (isProtocolRelative(raw)) {
      return '';
    }

    try {
      const resolved = new URL(raw, window.location.origin);
      const isElsewhere = resolved.origin !== window.location.origin;
      if (isElsewhere || isProtocolRelative(decodePath(resolved.pathname))) {
        return '';
      }
      return `${resolved.pathname}${resolved.search}${resolved.hash}`;
    }
    catch {
      return '';
    }
  }

  try {
    const resolved = new URL(bareWebAddress.test(raw) ? `https://${raw}` : raw);
    return safeExternalProtocols.has(resolved.protocol) ? resolved.href : '';
  }
  catch {
    return '';
  }
}

export function isInternalHref(href) {
  return href !== '' && (href.startsWith('/') || href.startsWith('#'));
}

// An image loads from a path on this site or a web address. Anything else, such as a mailto
// link, shows its caption.
export function isLoadableImage(src) {
  return src.startsWith('/') || src.startsWith('http://') || src.startsWith('https://');
}

// Captures whether it's an image, then the destination.
const markdownLink = /(!?)\[[^\]]*\]\(\s*([^)\s]+)/g;

// For the editor: each link that will show as plain text, and each image that will show as its
// caption, once.
export function findUnresolvedLinks(markdown) {
  const found = [...(markdown ?? '').matchAll(markdownLink)]
    .filter(([, isImage, url]) => {
      const resolved = resolveLink(url);
      return !resolved || (isImage && !isLoadableImage(resolved));
    })
    .map(([, , url]) => url);
  return [...new Set(found)];
}

// The text with an embed, such as `@item:ringblade`, in place of the input's selection, set off
// from the text around it.
export function insertEmbed(text, input, embed) {
  const start = input?.selectionStart ?? text.length;
  const end = input?.selectionEnd ?? text.length;
  const before = text.slice(0, start);
  const after = text.slice(end);
  const lead = before && !/\s$/.test(before) ? ' ' : '';
  const trail = after && !/^\s/.test(after) ? ' ' : '';

  return `${before}${lead}${embed}${trail}${after}`;
}

// Markdown percent-encodes a destination, so `/\evil.com` arrives as `/%5Cevil.com`, which is
// on this site until something decodes it.
function decodePath(pathname) {
  try {
    return decodeURIComponent(pathname);
  }
  catch {
    return pathname;
  }
}

function isProtocolRelative(path) {
  return path.startsWith('//') || path.startsWith('/\\');
}
