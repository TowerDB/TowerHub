import { Box, Skeleton } from '@mui/material';
import { useTheme } from '../../utilities/hooks/useTheme';

const itemCount = 6;

// Laid out like BuildCard, whose name and author are one line, so the card takes its place
// without moving anything. The item tiles wrap at the same widths. Change the two together.
export function BuildCardSkeleton() {
  const theme = useTheme();
  const styles = getStyles(theme);

  return (
    <Box sx={styles.root}>
      <Box sx={styles.text}>
        <Skeleton variant="text" sx={styles.title} />
        <Skeleton variant="text" sx={styles.author} />
      </Box>
      <Box sx={styles.items}>
        {
          Array.from({ length: itemCount }, (_, index) => (
            <Skeleton key={index} variant="rounded" sx={styles.item} />
          ))
        }
      </Box>
      <Box sx={styles.footer}>
        <Skeleton variant="rounded" sx={styles.tag} />
        <Skeleton variant="rounded" sx={styles.tag} />
      </Box>
    </Box>
  );
}

function getStyles(theme) {
  return {
    root: {
      display: 'flex',
      flexDirection: 'column',
      gap: 1.5,
      height: '100%',
      p: 2,
      bgcolor: theme.palette.background.paper,
      border: `1px solid ${theme.palette.divider}`,
      borderRadius: 1,
    },
    text: {
      display: 'flex',
      flexDirection: 'column',
      gap: 0.5,
    },
    // Sized by the same type styles as the text they stand in for.
    title: {
      typography: 'h5',
      width: '60%',
    },
    author: {
      typography: 'overline',
      width: '30%',
    },
    items: {
      display: 'flex',
      flexWrap: 'wrap',
      gap: 1,
    },
    // An IconTile of size 5.
    item: {
      width: theme.spacing(5),
      height: theme.spacing(5),
      borderRadius: theme.tokens.radius.sm,
    },
    // As tall as a small label Chip and the set bonus icons beside it.
    footer: {
      display: 'flex',
      gap: 1,
      mt: 'auto',
    },
    tag: {
      width: theme.spacing(8),
      height: theme.spacing(3),
      borderRadius: theme.tokens.radius.sm,
    },
  };
}
