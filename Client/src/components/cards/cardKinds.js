import { BuildCard, BuildCardSkeleton } from '../builds/BuildCard';
import { CompactThumbnailCard, CompactThumbnailCardSkeleton } from './CompactThumbnailCard';
import { ThumbnailCard, ThumbnailCardSkeleton } from './ThumbnailCard';

// Each card is paired with the skeleton laid out like it, so a list names one kind and can't
// mismatch them.
export const cardKinds = {
  thumbnail: { Card: ThumbnailCard, Skeleton: ThumbnailCardSkeleton },
  compact: { Card: CompactThumbnailCard, Skeleton: CompactThumbnailCardSkeleton },
  build: { Card: BuildCard, Skeleton: BuildCardSkeleton },
};
