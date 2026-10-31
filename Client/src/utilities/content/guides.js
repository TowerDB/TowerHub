import { formatDate } from './date';

// A ThumbnailCard's props for the guide. A draft is dated by when it was last saved, and its
// address opens it in the editor.
export function getGuideCard(guide, isDraft = false) {
  return {
    to: `/guides/${guide.slug}`,
    overline: isDraft
      ? `Draft - ${formatDate(guide.updatedAt ?? guide.publishedAt)}`
      : `${guide.author} - ${formatDate(guide.publishedAt)}`,
    title: guide.title,
    summary: guide.summary,
  };
}
