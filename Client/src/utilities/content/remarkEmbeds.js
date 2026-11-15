// Not after a word character, so an email address or a path isn't an embed.
const embedPattern
  = /(?<![\w@/.-])@(item|build|mechanic|ability):([a-z0-9]+(?:-[a-z0-9]+)*)/g;

// Skipped so an @ in code or a link's text stays as typed.
const literalTypes = new Set(['code', 'inlineCode', 'link', 'linkReference', 'definition']);

const ornamentText = '<--->';

// Turns @item:slug, @build:slug, @mechanic:slug and @ability:slug in running text into an
// `item-embed`, `build-embed`, `mechanic-embed` or `ability-embed` element, which MarkdownBody
// renders as a MarkdownItem, MarkdownBuild, MarkdownMechanic or MarkdownAbility. Whether the slug
// is real is decided at render time, when the game data or the build is at hand.
//
// A paragraph holding only <---> becomes an `ornament-rule` element, rendered as a
// MarkdownOrnament. It has to stand alone between blank lines. CommonMark leaves <---> as text, so
// no rehype-raw is involved.
export function remarkEmbeds() {
  return (tree) => {
    embed(tree);
  };
}

function embed(parent) {
  if (!parent.children) {
    return;
  }

  const children = [];
  for (const child of parent.children) {
    if (child.type === 'text') {
      children.push(...split(child.value));
    }
    else if (isOrnament(child)) {
      children.push({ type: 'ornamentRule', data: { hName: 'ornament-rule' } });
    }
    else {
      if (!literalTypes.has(child.type)) {
        embed(child);
      }
      children.push(child);
    }
  }
  parent.children = children;
}

function isOrnament(node) {
  return node.type === 'paragraph'
    && node.children.length === 1
    && node.children[0].type === 'text'
    && node.children[0].value.trim() === ornamentText;
}

function split(text) {
  const nodes = [];
  let last = 0;
  for (const match of text.matchAll(embedPattern)) {
    if (match.index > last) {
      nodes.push({ type: 'text', value: text.slice(last, match.index) });
    }
    nodes.push({
      type: `${match[1]}Embed`,
      data: { hName: `${match[1]}-embed`, hProperties: { slug: match[2] } },
      children: [{ type: 'text', value: match[0] }],
    });
    last = match.index + match[0].length;
  }

  if (last < text.length) {
    nodes.push({ type: 'text', value: text.slice(last) });
  }

  return nodes;
}
