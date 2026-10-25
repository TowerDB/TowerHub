import { Box } from '@mui/material';
import { useTheme } from '../../utilities/hooks/useTheme';
import { EternalThumbnail } from './EternalThumbnail';
import { CardSkeleton } from '../skeletons/CardSkeleton';
import { LoadingRegion } from '../skeletons/LoadingRegion';

const skeletonCount = 12;

export function EternalGrid({ eternals, isLoading }) {
  const theme = useTheme();
  const styles = getStyles(theme);

  return isLoading
    ? (
        <LoadingRegion
          label="Loading eternals"
          count={skeletonCount}
          Skeleton={EternalSkeleton}
          sx={styles.root}
        />
      )
    : eternals
      ? (
          <Box component="ul" sx={styles.root}>
            {
              eternals.map((eternal) => (
                <li key={eternal.slug}>
                  <EternalThumbnail eternal={eternal} />
                </li>
              ))
            }
          </Box>
        )
      : null;
}

function EternalSkeleton() {
  return <CardSkeleton mediaAspectRatio="3 / 4" />;
}

function getStyles(theme) {
  return {
    root: {
      display: 'grid',
      gridTemplateColumns: {
        xs: 'repeat(2, minmax(0, 1fr))',
        sm: `repeat(auto-fill, minmax(${theme.spacing(18)}, 1fr))`,
      },
      gap: { xs: 1.5, sm: 2 },
      m: 0,
      p: 0,
      listStyle: 'none',
    },
  };
}
