import { Skeleton, Stack } from '@mui/material';
import { useTheme } from '../../utilities/hooks/useTheme';

export function StackSkeleton({ heights, label }) {
  const theme = useTheme();
  const styles = getStyles(theme);

  return (
    <Stack role="progressbar" aria-label={label} sx={styles.root}>
      {
        heights.map((height, index) => (
          <Skeleton key={index} variant="rounded" sx={styles.block(height)} />
        ))
      }
    </Stack>
  );
}

function getStyles(theme) {
  return {
    root: {
      gap: 1.5,
    },
    block: (height) => ({
      height: theme.spacing(height),
    }),
  };
}
