import { BuildCard } from '../builds/BuildCard';
import { BuildCardSkeleton } from '../skeletons/BuildCardSkeleton';
import { ThumbnailCardSkeleton } from '../skeletons/ThumbnailCardSkeleton';
import { ThumbnailCard } from './ThumbnailCard';

// Each card is paired with the skeleton laid out like it, so a list names one kind and can't
// mismatch them.
export const cardKinds = {
  thumbnail: { Card: ThumbnailCard, Skeleton: ThumbnailCardSkeleton },
  build: { Card: BuildCard, Skeleton: BuildCardSkeleton },
};
