import SearchIcon from '@mui/icons-material/Search';
import { AppBar, Box, Container, IconButton, Link, Toolbar, Typography } from '@mui/material';
import { Link as RouterLink } from 'react-router';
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
  // On phones the search is an icon until its field has focus.
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const searchInputRef = useRef(null);

  useEffect(() => {
    function updateScrollState() {
      setIsScrolled(window.scrollY > theme.tokens.layout.headerShadowOffset);
    }

    updateScrollState();
    window.addEventListener('scroll', updateScrollState, { passive: true });
    return () => window.removeEventListener('scroll', updateScrollState);
  }, [theme.tokens.layout.headerShadowOffset]);

  useEffect(() => {
    function handleShortcut(event) {
      const target = event.target;
      const isEditable = target instanceof HTMLElement
        && (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName));

      if (event.key === 'Escape') {
        searchInputRef.current?.blur();
        return;
      }

      if (event.key !== '/' || event.altKey || event.ctrlKey || event.metaKey || isEditable) {
        return;
      }

      event.preventDefault();
      searchInputRef.current?.focus();
    }

    window.addEventListener('keydown', handleShortcut);
    return () => window.removeEventListener('keydown', handleShortcut);
  }, []);

  // Focuses during the tap itself, since iOS only raises the keyboard for focus a gesture gives.
  function focusSearch() {
    searchInputRef.current?.focus();
  }

  function handleSearchBlur(event) {
    if (!event.currentTarget.contains(event.relatedTarget)) {
      setIsSearchFocused(false);
    }
  }

  return (
    <AppBar position="sticky" sx={[styles.root, isScrolled && styles.scrolled]}>
      <Container>
        <Toolbar disableGutters sx={styles.toolbar}>
          <MobileNavigation />
          <Link component={RouterLink} to="/" underline="none" sx={styles.brandLink}>
            <Box component="img" src={logo} alt="" width={134} height={192} sx={styles.logo} />
            <Typography variant="brand">TowerHub</Typography>
          </Link>
          <DesktopNavigation eternals={eternals ?? []} />
          <Box sx={styles.searchSlot}>
            <IconButton
              aria-label="Open search"
              onClick={focusSearch}
              sx={[styles.searchButton, isSearchFocused && styles.hidden]}
            >
              <SearchIcon />
            </IconButton>
            <Box
              onFocus={() => setIsSearchFocused(true)}
              onBlur={handleSearchBlur}
              sx={[styles.search, isSearchFocused && styles.searchExpanded]}
            >
              <SearchBox inputRef={searchInputRef} showShortcut />
            </Box>
          </Box>
          <Box sx={styles.account}><AccountMenu /></Box>
        </Toolbar>
      </Container>
    </AppBar>
  );
}

function getStyles(theme) {
  const searchTransition = {
    duration: theme.tokens.motion.duration.short,
    easing: theme.tokens.motion.easing.enter,
  };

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
    // Below lg the menu button takes the logo's place.
    brandLink: {
      display: { xs: 'none', lg: 'flex' },
      alignItems: 'center',
      gap: 1.5,
      flexShrink: 0,
      color: theme.palette.text.primary,
    },
    logo: {
      height: theme.spacing(4),
      width: 'auto',
    },
    // On phones, the space between the menu button and the account, which the field grows into.
    searchSlot: {
      position: 'relative',
      display: 'flex',
      alignItems: 'center',
      flex: 1,
      minWidth: 0,
      maxWidth: { lg: theme.spacing(38) },
    },
    searchButton: {
      display: { xs: 'inline-flex', lg: 'none' },
      minWidth: theme.spacing(5.5),
      minHeight: theme.spacing(5.5),
      color: theme.palette.text.primary,
      transition: theme.transitions.create('opacity', searchTransition),
    },
    hidden: {
      opacity: 0,
      pointerEvents: 'none',
    },
    // Sits over the icon at the icon's width, and stays focusable so tapping the icon can focus it.
    // The phone values stay out of media queries, which would outrank searchExpanded.
    search: {
      display: 'flex',
      alignItems: 'center',
      position: 'absolute',
      inset: '0 auto 0 0',
      width: theme.spacing(5.5),
      overflow: 'hidden',
      opacity: 0,
      pointerEvents: 'none',
      transition: theme.transitions.create(['width', 'opacity'], searchTransition),
      [theme.breakpoints.up('lg')]: {
        position: 'static',
        width: '100%',
        overflow: 'visible',
        opacity: 1,
        pointerEvents: 'auto',
      },
    },
    searchExpanded: {
      width: '100%',
      opacity: 1,
      pointerEvents: 'auto',
    },
    account: {
      display: 'flex',
      alignItems: 'center',
      flexShrink: 0,
    },
  };
}
