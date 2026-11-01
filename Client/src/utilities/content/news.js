import fallbackImage from '../../assets/artwork/fallback.webp';
import towerNews from '../../assets/TowerNews.webp';
import { formatDate } from './date';
import { sortOptions } from './sort';

// The account the API publishes TowerHub's own articles under.
const towerHubOfficial = 'TowerHub Official';

// The API's NewsCategory values, with how each reads.
export const categories = {
  Announcement: 'Announcement',
  News: 'News',
  PatchNotes: 'Patch notes',
};

// Steam's cover art when the article has some. TowerHub's own articles never do, so they show the
// news banner.
export function getCoverImage(article) {
  const placeholder = article.author === towerHubOfficial ? towerNews : fallbackImage;
  return article.imageUrl || placeholder;
}

// News has no ratings, so it has no top.
export const newsSorts = sortOptions.filter((option) => option.value !== 'top');

// A ThumbnailCard's props for the article.
export function getNewsCard(article) {
  return {
    to: `/news/${article.slug}`,
    imageUrl: article.imageUrl || (article.author === towerHubOfficial ? towerNews : undefined),
    overline: `${categories[article.category]} - ${formatDate(article.publishedAt)}`,
    title: article.title,
    summary: article.summary,
  };
}
