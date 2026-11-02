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

// Each title's text, or null when there are no titles. Text the titles don't account for, such as
// a section since renamed or removed, stays in the section before it, or the first when nothing
// is before it, for the author to move or delete.
export function splitSections(body, titles) {
  if (!titles.length) {
    return null;
  }

  const leading = [];
  const lines = {};
  let current = null;

  for (const line of body.split('\n')) {
    const title = line.match(sectionHeading)?.[1];
    if (titles.includes(title) && !lines[title]) {
      lines[title] = [];
      current = title;
    }
    else {
      (current ? lines[current] : leading).push(line);
    }
  }

  // Text before any known heading goes at the start of the first section.
  lines[titles[0]] = [...leading, ...(lines[titles[0]] ?? [])];

  return Object.fromEntries(titles.map((title) => [title, lines[title]?.join('\n').trim() ?? '']));
}

export function getHeadingError(text) {
  return reservedHeading.test(text)
    ? 'Start your own headings at ###. The section title above uses ##.'
    : '';
}
