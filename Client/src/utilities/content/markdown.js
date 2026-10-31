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
