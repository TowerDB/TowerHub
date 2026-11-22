import { UserBadge } from '../../components/users/UserBadge';
import { formatDate } from './date';
import { getGuideThumbnail } from './guideThumbnails';

// A ThumbnailCard's props for the guide. A draft is dated by when it was last saved, and its
// address opens it in the editor.
export function getGuideCard(guide, isDraft = false) {
  return {
    to: `/guides/${guide.slug}`,
    imageUrl: getGuideThumbnail(guide.thumbnail),
    overline: isDraft
      ? `Draft - ${formatDate(guide.updatedAt ?? guide.publishedAt)}`
      : <>{guide.author}<UserBadge badge={guide.authorBadge} />{` - ${formatDate(guide.publishedAt)}`}</>,
    title: guide.title,
    summary: guide.summary,
  };
}
