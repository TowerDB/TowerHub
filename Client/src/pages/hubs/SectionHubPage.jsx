import { Box, Typography } from '@mui/material';
import { PageMeta } from '../../components/layout/PageMeta';
import { useTheme } from '../../utilities/hooks/useTheme';

// `metaTitle` and `metaDescription` name the page in its tab and link previews, where the heading
// alone wouldn't say what the page is, or the description isn't text.
export function SectionHubPage({
  title,
  description,
  metaTitle = title,
  metaDescription = description,
  actions,
  noIndex = false,
  children,
}) {
  const theme = useTheme();
  const styles = getStyles(theme);

  return (
    <Box component="section" aria-labelledby="section-heading" sx={styles.root}>
      <PageMeta title={metaTitle} description={metaDescription} noIndex={noIndex} />
      <Box sx={styles.header}>
        <Box>
          <Typography variant="h1" id="section-heading">{title}</Typography>
          <Typography sx={styles.description}>{description}</Typography>
        </Box>
        {actions}
      </Box>
      <Box sx={styles.content}>{children}</Box>
    </Box>
  );
}

function getStyles(theme) {
  return {
    root: {
      display: 'flex',
      flexDirection: 'column',
      gap: 3,
    },
    header: {
      display: 'flex',
      flexWrap: 'wrap',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 2,
    },
    description: {
      mt: 1,
      color: theme.palette.text.secondary,
    },
  };
}
