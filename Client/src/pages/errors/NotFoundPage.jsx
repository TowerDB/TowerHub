import { Stack, Typography } from '@mui/material';
import { PageMeta } from '../../components/layout/PageMeta';
import { useTheme } from '../../utilities/hooks/useTheme';

export function NotFoundPage() {
  const theme = useTheme();
  const styles = getStyles(theme);

  return (
    <Stack component="section" sx={styles.root}>
      <PageMeta title="Lost in the tower" noIndex />
      <Typography variant="h1">Lost in the tower</Typography>
      <Typography sx={styles.message}>
        There's nothing at this address. The link may be wrong, or the page may have moved.
      </Typography>
    </Stack>
  );
}

function getStyles(theme) {
  return {
    root: {
      alignItems: 'flex-start',
      gap: 2,
    },
    message: {
      color: theme.palette.text.secondary,
    },
    homeButton: {
      minHeight: theme.spacing(theme.tokens.layout.buttonHeight),
    },
  };
}
