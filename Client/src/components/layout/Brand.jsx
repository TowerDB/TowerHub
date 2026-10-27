import { Box, Typography } from '@mui/material';
import logo from '../../assets/logo.webp';
import { useTheme } from '../../utilities/hooks/useTheme';

// With isInlineOnDesktop the logo and wordmark sit side by side from md up.
export function Brand({ isInlineOnDesktop = false }) {
  const theme = useTheme();
  const styles = getStyles(theme, isInlineOnDesktop);

  return (
    <Box sx={styles.root}>
      <Box sx={styles.row}>
        <Box component="img" src={logo} alt="" width={134} height={192} sx={styles.logo} />
        <Typography variant="brand" sx={styles.name}>TowerHub</Typography>
      </Box>
      <Typography variant="body2" sx={styles.tagline}>
        The Arkheron database and community hub.
      </Typography>
    </Box>
  );
}

function getStyles(theme, isInlineOnDesktop) {
  return {
    root: {
      display: 'flex',
      flexDirection: 'column',
      alignItems: { xs: 'center', md: isInlineOnDesktop ? 'flex-start' : 'center' },
      gap: 1,
      textAlign: { xs: 'center', md: isInlineOnDesktop ? 'left' : 'center' },
    },
    row: {
      display: 'flex',
      flexDirection: { xs: 'column', md: isInlineOnDesktop ? 'row' : 'column' },
      alignItems: 'center',
      gap: { xs: 1.5, md: isInlineOnDesktop ? 1 : 1.5 },
    },
    logo: {
      height: {
        xs: theme.spacing(12),
        md: isInlineOnDesktop ? theme.spacing(4) : theme.spacing(12),
      },
      width: 'auto',
    },
    name: {
      fontSize: { xs: '1.5rem', md: isInlineOnDesktop ? '1rem' : '1.5rem' },
    },
    tagline: {
      color: theme.palette.text.secondary,
    },
  };
}
