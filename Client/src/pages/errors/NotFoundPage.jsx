import { Link, Stack, Typography } from '@mui/material';
import { Link as RouterLink } from 'react-router';
import PageMeta from '../../components/PageMeta';
import useTheme from '../../utilities/hooks/useTheme';

// The server answers every client route with index.html and a 200, so noindex is what keeps
// search engines from listing addresses that don't exist.
export default function NotFoundPage() {
  const theme = useTheme();
  const styles = getStyles(theme);

  return (
    <Stack component="section" sx={styles.root}>
      <PageMeta title="Page not found" noIndex />
      <Typography variant="h1">Page not found</Typography>
      <Typography sx={styles.message}>
        There's nothing at this address. The link may be wrong, or the page may have moved.
      </Typography>
      <Link component={RouterLink} to="/" sx={styles.homeLink}>Go to the home page</Link>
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
    homeLink: {
      display: 'flex',
      alignItems: 'center',
      minHeight: theme.spacing(5.5),
    },
  };
}
