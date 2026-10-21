import { Box } from '@mui/material';
import { useTheme } from '../../utilities/hooks/useTheme';
import { EternalThumbnail } from './EternalThumbnail';
import { CardSkeleton } from '../skeletons/CardSkeleton';

const skeletonCount = 12;

export function EternalGrid({ eternals, isLoading }) {
  const theme = useTheme();
  const styles = getStyles(theme);

  return isLoading
    ? <EternalGridSkeleton />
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

function EternalGridSkeleton() {
  const theme = useTheme();
  const styles = getStyles(theme);

  return (
    <Box role="progressbar" aria-label="Loading eternals" sx={styles.root}>
      {
        Array.from({ length: skeletonCount }, (_, index) => (
          <CardSkeleton key={index} mediaAspectRatio="3 / 4" />
        ))
      }
    </Box>
  );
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
