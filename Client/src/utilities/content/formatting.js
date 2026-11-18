// What the editor's toolbar can write. A change here needs the same change to MarkdownBody.
// - wrap: `before` and `after` around the selection, or `placeholder` when nothing is selected.
// - line: `prefix` at the start of each selected line.
// - block: `text` on lines of its own, with `placeholder` inside it selected.
export const formats = {
  bold: { type: 'wrap', before: '**', after: '**', placeholder: 'bold' },
  italic: { type: 'wrap', before: '*', after: '*', placeholder: 'italic' },
  subheading: { type: 'line', prefix: '### ' },
  bullets: { type: 'line', prefix: '- ' },
  code: { type: 'wrap', before: '`', after: '`', placeholder: 'code' },
  quote: { type: 'line', prefix: '> ' },
  codeBlock: { type: 'block', text: '```\ncode\n```', placeholder: 'code' },
  rule: { type: 'block', text: '---' },
  divider: { type: 'block', text: '<--->' },
  table: {
    type: 'block',
    text: '| Item | Slot |\n| ---- | ---- |\n| Ringblade | Weapon |',
  },
  link: { type: 'wrap', before: '[', after: '](/eternals/ravah)', placeholder: 'text' },
  externalLink: { type: 'wrap', before: '[', after: '](https://www.arkheron.com)', placeholder: 'text' },
  image: {
    type: 'wrap',
    before: '![',
    after: '](https://example.com/shot.png)',
    placeholder: 'Caption',
  },
  video: {
    type: 'block',
    text: '```yt\nhttps://www.youtube.com/watch?v=2q-vxoejYf4\n```',
    placeholder: 'https://www.youtube.com/watch?v=2q-vxoejYf4',
  },
};

// The text with a format applied at the selection of `input`, or at the end when there's none,
// and the selection to leave afterwards.
export function applyFormat(text, input, format) {
  const start = input?.selectionStart ?? text.length;
  const end = input?.selectionEnd ?? text.length;

  if (format.type === 'wrap') {
    return wrap(text, start, end, format);
  }
  else if (format.type === 'line') {
    return prefixLines(text, start, end, format.prefix);
  }

  return insertBlock(text, start, end, format);
}

function wrap(text, start, end, { before, after, placeholder }) {
  const inner = text.slice(start, end) || placeholder;
  const selectionStart = start + before.length;

  return {
    text: `${text.slice(0, start)}${before}${inner}${after}${text.slice(end)}`,
    selectionStart,
    selectionEnd: selectionStart + inner.length,
  };
}

function prefixLines(text, start, end, prefix) {
  const lineStart = text.lastIndexOf('\n', start - 1) + 1;
  const lineEnd = text.indexOf('\n', end) === -1 ? text.length : text.indexOf('\n', end);
  const lines = text.slice(lineStart, lineEnd).split('\n').map((line) => `${prefix}${line}`);
  const prefixed = lines.join('\n');
  const caret = lineStart + prefixed.length;

  return {
    text: `${text.slice(0, lineStart)}${prefixed}${text.slice(lineEnd)}`,
    selectionStart: caret,
    selectionEnd: caret,
  };
}

// Set off by a blank line either side, so it parses on its own.
function insertBlock(text, start, end, { text: block, placeholder }) {
  const before = text.slice(0, start);
  const after = text.slice(end);
  const lead = before ? separator(before.match(/\n*$/)[0].length) : '';
  const trail = after ? separator(after.match(/^\n*/)[0].length) : '';
  const blockStart = before.length + lead.length;
  const offset = placeholder ? block.indexOf(placeholder) : -1;
  const selectionStart = offset === -1 ? blockStart + block.length : blockStart + offset;

  return {
    text: `${before}${lead}${block}${trail}${after}`,
    selectionStart,
    selectionEnd: offset === -1 ? selectionStart : selectionStart + placeholder.length,
  };
}

function separator(newlines) {
  return '\n'.repeat(Math.max(0, 2 - newlines));
}
