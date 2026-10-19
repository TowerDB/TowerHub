import { Box } from '@mui/material';
import useTheme from '../../utilities/hooks/useTheme';

// One part of a Card, divided from what's above it.
export default function CardSection({ children }) {
  const theme = useTheme();
  const styles = getStyles(theme);

  return <Box sx={styles.root}>{children}</Box>;
}

function getStyles(theme) {
  return {
    root: {
      display: 'flex',
      flexDirection: 'column',
      gap: 0.5,
      px: 2,
      py: 1.5,
      borderTop: `1px solid ${theme.palette.divider}`,
    },
  };
}
