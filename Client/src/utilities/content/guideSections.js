// A guide written in a template is plain Markdown, with each section under a `## Title` line and
// an empty section left out. Authors' own headings start at ###, so it splits back into sections.
const sectionHeading = /^##[ \t]+(.+?)[ \t]*$/;
const reservedHeading = /^ {0,3}#{1,2}(\s|$)/m;

// The body from each section's `{ heading, text }`. One with no heading is the whole body.
export function joinSections(sections) {
  return sections
    .filter(({ text }) => text)
    .map(({ heading, text }) => (heading ? `## ${heading}\n\n${text}` : text))
    .join('\n\n');
}

// Each title's text, or null when the body doesn't fit these titles.
export function splitSections(body, titles) {
  const lines = {};
  let current = null;

  for (const line of body.split('\n')) {
    const title = line.match(sectionHeading)?.[1];
    if (titles.includes(title) && !lines[title]) {
      lines[title] = [];
      current = title;
    }
    else if (reservedHeading.test(line) || (!current && line.trim())) {
      return null;
    }
    else if (current) {
      lines[current].push(line);
    }
  }

  return Object.fromEntries(titles.map((title) => [title, lines[title]?.join('\n').trim() ?? '']));
}

export function getHeadingError(text) {
  return reservedHeading.test(text)
    ? 'Start your own headings at ###. The section title above uses ##.'
    : '';
}
