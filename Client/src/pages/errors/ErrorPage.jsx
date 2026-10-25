import { Button, Stack, Typography } from '@mui/material';
import { PageMeta } from '../../components/layout/PageMeta';
import { useTheme } from '../../utilities/hooks/useTheme';

// The route error boundary. A failed page chunk, such as after a deploy, lands here too.
export function ErrorPage() {
  const theme = useTheme();
  const styles = getStyles(theme);

  return (
    <Stack component="section" sx={styles.root}>
      <PageMeta title="Something went wrong" noIndex />
      <Typography variant="h1">Something went wrong</Typography>
      <Typography sx={styles.message}>
        This page hit an unexpected error. If the problem persists, please contact the developers on
        discord.
      </Typography>
      <Button variant="contained" sx={styles.button} onClick={() => window.location.reload()}>
        Reload
      </Button>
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
    button: {
      minHeight: theme.spacing(theme.tokens.layout.buttonHeight),
    },
  };
}
