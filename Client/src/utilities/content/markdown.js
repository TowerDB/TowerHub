// The API's RichMarkdown uses the same pattern and refuses without saying why, so the editor says
// it first. See there for why it reads the raw text.
const richMarkdown = new RegExp([
  /!\[/,
  /https?:/,
  /mailto:/,
  /(?<![a-z0-9])www\./,
  /[a-z0-9._+-]@[a-z0-9_-]+\.[a-z0-9_-]/,
  /@(?:item|build):/,
  /\](?:\(|:)<?(?:[a-z0-9-]+\.)+[a-z]/,
  /&#?[a-z0-9]+;/,
].map(({ source }) => source).join('|'), 'i');

// A link's destination can start on a later line, even of a quote.
const destinationGap = /(\]\(|\]:)[\s>]+/g;

// Each word with an image, an embed or a link off this site in it, once.
export function findRichMarkdown(markdown) {
  const words = (markdown ?? '')
    .replaceAll('\\', '')
    .replace(destinationGap, '$1')
    .split(/\s+/);

  return [...new Set(words.filter((word) => richMarkdown.test(word)))];
}

export function getRichMarkdownError(markdown) {
  const found = findRichMarkdown(markdown);

  return found.length > 0
    ? `Only creators and admins can use images, embeds and links to other sites. Remove: ${found.join(', ')}`
    : '';
}

// Markdown as one line of plain text, near enough for a search result, without parsing it: links
// and images keep their text, and an embed its slug. A lone ~ stays, as it's how players write
// "about".
export function stripMarkdown(markdown) {
  return markdown
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/^\s*(?:#{1,6}|>|[-*+]|\d+\.)\s+/gm, '')
    .replace(/^[\s|:-]+$/gm, '')
    .replace(/@(?:item|build):|[*_`|]|~~/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}
