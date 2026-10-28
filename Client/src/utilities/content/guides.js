import { formatDate } from './date';
import { getCardArt } from '../game/gameArt';

export const maxTitleLength = 60;
export const maxSummaryLength = 300;

export function canWriteGuides(user) {
  return user?.role === 'Creator' || user?.role === 'Admin';
}

// A ThumbnailCard's props for the guide, with its eternal's art.
export function getGuideCard(guide) {
  return {
    to: `/guides/${guide.id}`,
    imageUrl: guide.eternal && getCardArt(guide.eternal.slug),
    overline: `${guide.author} - ${formatDate(guide.publishedAt)}`,
    title: guide.title,
    summary: guide.summary,
  };
}
