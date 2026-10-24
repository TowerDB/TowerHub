import { AppBar, Box, Container, Link, Toolbar, Typography } from '@mui/material';
import { Link as RouterLink } from 'react-router';
import logo from '../../assets/logo.webp';
import { useTheme } from '../../utilities/hooks/useTheme';
import { AccountMenu } from './AccountMenu';
import { SearchBox } from './SearchBox';

export function Header() {
  const theme = useTheme();
  const styles = getStyles(theme);

  return (
    <AppBar position="sticky" sx={styles.root}>
      <Container>
        <Toolbar disableGutters sx={styles.toolbar}>
          <Link component={RouterLink} to="/" underline="none" sx={styles.brandLink}>
            <Box component="img" src={logo} alt="" width={134} height={192} sx={styles.logo} />
            <Typography variant="brand" sx={styles.brand}>TowerHub</Typography>
          </Link>
          <SearchBox />
          <Box sx={styles.account}>
            <AccountMenu />
          </Box>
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
      gap: { xs: 3, md: 5 },
    },
    brandLink: {
      display: 'flex',
      alignItems: 'center',
      gap: 1.5,
      color: theme.palette.text.primary,
    },
    // The wordmark makes room for the search on a phone.
    brand: {
      display: { xs: 'none', sm: 'block' },
    },
    logo: {
      height: theme.spacing(4),
      width: 'auto',
    },
    // Stretches to the header's full height, so each link is a tall touch target.
    nav: {
      display: 'flex',
      alignSelf: 'stretch',
      gap: { xs: 1, md: 2 },
    },
    navLink: {
      'position': 'relative',
      'display': 'flex',
      'alignItems': 'center',
      'px': 1,
      'color': theme.palette.text.secondary,
      'transition': theme.transitions.create('color'),
      '&:hover': {
        color: theme.palette.text.primary,
      },
      '&[aria-current="page"]': {
        color: theme.palette.primary.main,
      },
      '&[aria-current="page"]::after': {
        content: '""',
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: 0,
        height: '2px',
        bgcolor: theme.palette.primary.main,
        boxShadow: theme.tokens.shadows.glowSm,
      },
    },
    account: {
      display: 'flex',
      alignItems: 'center',
      ml: 'auto',
    },
  };
}
