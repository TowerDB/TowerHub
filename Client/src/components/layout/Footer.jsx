import { Box, Container, Stack, Typography } from '@mui/material';
import useTheme from '../../utilities/hooks/useTheme';

export default function Footer() {
  const theme = useTheme();
  const styles = getStyles(theme);

  return (
    <Box component="footer" sx={styles.root}>
      <Container sx={styles.content}>
        <Stack sx={styles.text}>
          <Typography variant="brand" sx={styles.brand}>TOWER</Typography>
          <Typography variant="body2" sx={styles.tagline}>
            The Arkheron database and community hub.
          </Typography>
          <Typography variant="caption" sx={styles.copyright}>
            © {new Date().getFullYear()} Tower. Not affiliated with Bonfire Studios or Arkheron.
          </Typography>
        </Stack>
      </Container>
    </Box>
  );
}

function getStyles(theme) {
  return {
    root: {
      mt: theme.tokens.layout.sectionGap,
      borderTop: `1px solid ${theme.palette.divider}`,
      background: theme.tokens.gradients.footer,
    },
    content: {
      pt: 4,
      pb: `calc(${theme.spacing(3)} + env(safe-area-inset-bottom))`,
    },
    text: {
      gap: 1,
    },
    brand: {
      fontSize: '1rem',
    },
    tagline: {
      color: theme.palette.text.secondary,
    },
    copyright: {
      color: theme.palette.text.muted,
    },
  };
}
