import { Box, Button, Typography } from '@mui/material';
import { Link as RouterLink, useLocation } from 'react-router';
import { PageMeta } from '../../components/layout/PageMeta';
import { comingSoonPagesByPath } from '../../components/layout/navigation';
import { useTheme } from '../../utilities/hooks/useTheme';

export function ComingSoonPage() {
  const theme = useTheme();
  const styles = getStyles(theme);
  const { pathname } = useLocation();
  const page = comingSoonPagesByPath[pathname];

  if (!page) {
    throw new Response(null, { status: 404 });
  }

  const backPath = getSectionPath(page.section);

  return (
    <Box component="section" aria-labelledby="coming-soon-heading" sx={styles.root}>
      <PageMeta title={page.title} description={page.description} noIndex />
      <Typography variant="overline" sx={styles.section}>{page.section}</Typography>
      <Typography variant="h1" id="coming-soon-heading">{page.title}</Typography>
      <Typography sx={styles.description}>{page.description}</Typography>
      <Typography sx={styles.note}>This destination is planned and isn't available yet.</Typography>
      <Button component={RouterLink} to={backPath} variant="outlined" sx={styles.back}>
        Back to {page.section}
      </Button>
    </Box>
  );
}

function getSectionPath(section) {
  const paths = {
    Guides: '/guides',
    Builds: '/builds',
    Tools: '/tools',
    Wiki: '/wiki',
    Resources: '/resources',
  };
  const path = paths[section];

  if (!path) {
    throw new Error(`No navigation route exists for the ${section} section.`);
  }

  return path;
}

function getStyles(theme) {
  return {
    root: {
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'flex-start',
      gap: 1.5,
      py: { xs: 4, md: 8 },
    },
    section: {
      color: theme.tokens.colors.navigationActive,
    },
    description: {
      color: theme.palette.text.secondary,
      maxWidth: theme.tokens.layout.readingWidth,
    },
    note: {
      color: theme.palette.text.secondary,
    },
    back: {
      minHeight: theme.spacing(5.5),
      mt: 1,
    },
  };
}
