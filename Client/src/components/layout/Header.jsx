import CloseIcon from '@mui/icons-material/Close';
import MenuIcon from '@mui/icons-material/Menu';
import SearchIcon from '@mui/icons-material/Search';
import { AppBar, Box, Container, IconButton, Link, Toolbar, Typography } from '@mui/material';
import { Link as RouterLink, useLocation } from 'react-router';
import { useEffect, useRef, useState } from 'react';
import logo from '../../assets/logo.webp';
import { useAppContext } from '../../utilities/hooks/useAppContext';
import { useTheme } from '../../utilities/hooks/useTheme';
import { AccountMenu } from './AccountMenu';
import { DesktopNavigation } from './DesktopNavigation';
import { MobileNavigation } from './MobileNavigation';
import { SearchBox } from './SearchBox';

export function Header() {
  const theme = useTheme();
  const styles = getStyles(theme);
  const { eternals } = useAppContext();
  const { pathname } = useLocation();
  const [mobileNavigationState, setMobileNavigationState] = useState({ pathname, open: false });
  const [mobileSearchState, setMobileSearchState] = useState({ pathname, open: false });
  const mobileNavigationOpen = mobileNavigationState.pathname === pathname
    && mobileNavigationState.open;
  const mobileSearchOpen = mobileSearchState.pathname === pathname
    && mobileSearchState.open;
  const [isScrolled, setIsScrolled] = useState(false);
  const searchInputRef = useRef(null);
  const menuButtonRef = useRef(null);

  useEffect(() => {
    function updateScrollState() {
      setIsScrolled(window.scrollY > theme.tokens.layout.headerShadowOffset);
    }

    updateScrollState();
    window.addEventListener('scroll', updateScrollState, { passive: true });
    return () => window.removeEventListener('scroll', updateScrollState);
  }, [theme.tokens.layout.headerShadowOffset]);

  useEffect(() => {
    if (mobileSearchOpen) {
      searchInputRef.current?.focus();
    }
  }, [mobileSearchOpen]);

  useEffect(() => {
    function handleShortcut(event) {
      const target = event.target;
      const isEditable = target instanceof HTMLElement
        && (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName));

      if (event.key === 'Escape') {
        if (mobileNavigationOpen) {
          setMobileNavigationState({ pathname, open: false });
          menuButtonRef.current?.focus();
        }
        else if (mobileSearchOpen) {
          setMobileSearchState({ pathname, open: false });
        }
        return;
      }

      if (event.key !== '/' || event.altKey || event.ctrlKey || event.metaKey || isEditable) {
        return;
      }

      event.preventDefault();
      setMobileNavigationState({ pathname, open: false });
      setMobileSearchState({ pathname, open: true });
    }

    window.addEventListener('keydown', handleShortcut);
    return () => window.removeEventListener('keydown', handleShortcut);
  }, [mobileNavigationOpen, mobileSearchOpen, pathname]);

  function toggleMobileNavigation() {
    setMobileSearchState({ pathname, open: false });
    setMobileNavigationState((current) => ({
      pathname,
      open: current.pathname === pathname ? !current.open : true,
    }));
  }

  function toggleMobileSearch() {
    setMobileNavigationState({ pathname, open: false });
    setMobileSearchState((current) => ({
      pathname,
      open: current.pathname === pathname ? !current.open : true,
    }));
  }

  function closeMobileNavigation() {
    setMobileNavigationState({ pathname, open: false });
  }

  return (
    <AppBar position="sticky" sx={[styles.root, isScrolled && styles.scrolled]}>
      <Container>
        <Toolbar disableGutters sx={styles.toolbar}>
          <IconButton
            ref={menuButtonRef}
            aria-label={mobileNavigationOpen ? 'Close navigation' : 'Open navigation'}
            aria-expanded={mobileNavigationOpen}
            aria-controls="mobile-primary-navigation"
            onClick={toggleMobileNavigation}
            sx={styles.mobileButton}
          >
            {mobileNavigationOpen ? <CloseIcon /> : <MenuIcon />}
          </IconButton>
          <Link component={RouterLink} to="/" underline="none" sx={styles.brandLink}>
            <Box component="img" src={logo} alt="" width={134} height={192} sx={styles.logo} />
            <Typography variant="brand" sx={styles.brand}>TowerHub</Typography>
          </Link>
          <DesktopNavigation eternals={eternals ?? []} />
          <SearchBox
            inputRef={searchInputRef}
            showShortcut
            sx={styles.search(mobileSearchOpen)}
          />
          <IconButton
            aria-label={mobileSearchOpen ? 'Close search' : 'Open search'}
            aria-expanded={mobileSearchOpen}
            aria-controls="header-search"
            onClick={toggleMobileSearch}
            sx={styles.mobileSearchButton}
          >
            <SearchIcon />
          </IconButton>
          <Box sx={styles.account}><AccountMenu /></Box>
        </Toolbar>
        <MobileNavigation
          open={mobileNavigationOpen}
          key={pathname}
          eternals={eternals ?? []}
          onNavigate={closeMobileNavigation}
        />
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
      boxShadow: 'none',
    },
    scrolled: {
      boxShadow: theme.tokens.shadows.header,
    },
    toolbar: {
      minHeight: theme.tokens.layout.headerHeight,
      height: theme.tokens.layout.headerHeight,
      position: 'relative',
      gap: { xs: 0.5, sm: 1, lg: 2 },
    },
    brandLink: {
      display: 'flex',
      alignItems: 'center',
      gap: { xs: 0.75, sm: 1.5 },
      flexShrink: 0,
      color: theme.palette.text.primary,
    },
    brand: {
      display: { xs: 'none', sm: 'block' },
    },
    logo: {
      height: theme.spacing(4),
      width: 'auto',
    },
    mobileButton: {
      'display': { xs: 'inline-flex', lg: 'none' },
      'minWidth': theme.spacing(5.5),
      'minHeight': theme.spacing(5.5),
      'color': theme.palette.text.primary,
      '&:focus-visible': {
        outline: `2px solid ${theme.tokens.colors.navigationActive}`,
        outlineOffset: 1,
      },
    },
    search: (isOpen) => ({
      flex: { lg: 1 },
      display: { xs: isOpen ? 'block' : 'none', lg: 'block' },
      position: { xs: 'absolute', lg: 'relative' },
      top: { xs: '100%', lg: 'auto' },
      left: { xs: 0, lg: 'auto' },
      right: { xs: 0, lg: 'auto' },
      zIndex: { xs: 1, lg: 'auto' },
      maxWidth: { lg: theme.spacing(38) },
      p: { xs: 1.5, lg: 0 },
      bgcolor: { xs: theme.palette.background.paper, lg: 'transparent' },
      borderBottom: { xs: `1px solid ${theme.palette.divider}`, lg: 0 },
    }),
    mobileSearchButton: {
      display: { xs: 'inline-flex', lg: 'none' },
      minWidth: theme.spacing(5.5),
      minHeight: theme.spacing(5.5),
      color: theme.palette.text.primary,
    },
    account: {
      display: 'flex',
      alignItems: 'center',
      flexShrink: 0,
      ml: { xs: 'auto', lg: 0 },
    },
  };
}
