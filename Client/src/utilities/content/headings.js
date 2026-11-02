const sectionHeading = /^ {0,3}##[ \t]+(.+?)[ \t]*#*[ \t]*$/;
const fence = /^ {0,3}(```|~~~)/;

// Rendered headings take this id from their line, so the contents and the page agree on it.
export function getHeadingId(line) {
  return `heading-${line}`;
}

// The `##` headings outside code fences, which are a guide's sections.
export function findHeadings(markdown) {
  const headings = [];
  let isFenced = false;

  (markdown || '').split('\n').forEach((text, index) => {
    if (fence.test(text)) {
      isFenced = !isFenced;
    }
    else if (!isFenced) {
      const title = text.match(sectionHeading)?.[1];
      if (title) {
        const line = index + 1;
        headings.push({ id: getHeadingId(line), title: title.replace(/[*_`[\]]/g, '') });
      }
    }
  });

  return headings;
}
