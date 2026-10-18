import { AppBar, Container, Link, Toolbar, Typography } from '@mui/material';
import { Link as RouterLink } from 'react-router';
import useTheme from '../utilities/useTheme';

export default function Header() {
  const theme = useTheme();
  const styles = getStyles(theme);

  return (
    <AppBar position="sticky" sx={styles.root}>
      <Container>
        <Toolbar disableGutters sx={styles.toolbar}>
          <Link component={RouterLink} to="/" underline="none" sx={styles.brandLink}>
            <Typography variant="brand">TOWER</Typography>
          </Link>
        </Toolbar>
      </Container>
    </AppBar>
  );
}

function getStyles(theme) {
  return {
    root: {
      background: theme.tokens.gradients.header,
      backdropFilter: 'blur(10px)',
      borderBottom: `1px solid ${theme.palette.divider}`,
      boxShadow: theme.tokens.shadows.header,
    },
    toolbar: {
      minHeight: theme.tokens.layout.headerHeight,
    },
    brandLink: {
      color: theme.palette.text.primary,
    },
  };
}
