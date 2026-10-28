import fallbackImage from '../../assets/fallback.webp';
import towerBackground from '../../assets/TowerBackground.webp';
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

// It's published as TowerHub Official, so the admin needs no username.
export function canPostNews(user) {
  return user?.role === 'Admin';
}

// Steam's cover art when the article has some. TowerHub's own articles never do, so they show the
// tower.
export function getCoverImage(article) {
  const placeholder = article.author === towerHubOfficial ? towerBackground : fallbackImage;
  return article.imageUrl || placeholder;
}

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
