import { formatDate } from './date';
import { sortOptions } from './sort';

// The API's NewsCategory values, with how each reads.
export const categories = {
  Announcement: 'Announcement',
  News: 'News',
  PatchNotes: 'Patch notes',
};

// News has no ratings, so it has no top.
export const newsSorts = sortOptions.filter((option) => option.value !== 'top');

// A ThumbnailCard's props for the article.
export function getNewsCard(article) {
  return {
    to: `/news/${article.slug}`,
    imageUrl: article.imageUrl,
    overline: `${categories[article.category]} - ${formatDate(article.publishedAt)}`,
    title: article.title,
    summary: article.summary,
  };
}
