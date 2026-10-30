import { Box, Link, Popper } from '@mui/material';
import { NavLink } from 'react-router';
import { useRef, useState } from 'react';
import { useHoverDelay } from '../../utilities/hooks/useHoverDelay';
import { useTheme } from '../../utilities/hooks/useTheme';
import { NavigationMenu } from './NavigationMenu';
import { navigationLinks } from './navigation';

export function DesktopNavigation() {
  const theme = useTheme();
  const styles = getStyles(theme);
  const linkRefs = useRef([]);
  // Only one link is in the Tab order; the arrow keys move between them.
  const [focusIndex, setFocusIndex] = useState(0);
  // Keyed by each link's address, so only one menu is ever open.
  const menu = useHoverDelay();

  function handleKeyDown(event) {
    const last = navigationLinks.length - 1;
    const targets = {
      ArrowRight: focusIndex === last ? 0 : focusIndex + 1,
      ArrowLeft: focusIndex === 0 ? last : focusIndex - 1,
      Home: 0,
      End: last,
    };
    const next = targets[event.key];

    if (next !== undefined) {
      event.preventDefault();
      linkRefs.current[next]?.focus();
    }
  }

  return (
    <Box sx={styles.root}>
      <Box component="nav" aria-label="Primary navigation" sx={styles.nav} onKeyDown={handleKeyDown}>
        {
          navigationLinks.map((link, index) => (
            <NavigationItem
              key={link.to}
              link={link}
              linkRef={(element) => {
                linkRefs.current[index] = element;
              }}
              isFocusable={index === focusIndex}
              isOpen={menu.active === link.to}
              onFocus={() => setFocusIndex(index)}
              onEnter={() => menu.enter(link.to)}
              onLeave={menu.leave}
              onNavigate={menu.close}
            />
          ))
        }
      </Box>
    </Box>
  );
}

// The menu sits inside the item, so the pointer stays on the item while it moves into the menu.
// It stays mounted once rendered, keeping what it has loaded.
function NavigationItem({
  link,
  linkRef,
  isFocusable,
  isOpen,
  onFocus,
  onEnter,
  onLeave,
  onNavigate,
}) {
  const theme = useTheme();
  const styles = getStyles(theme);
  const [anchorEl, setAnchorEl] = useState(null);

  return (
    <Box ref={setAnchorEl} onMouseEnter={onEnter} onMouseLeave={onLeave} sx={styles.item}>
      <Link
        ref={linkRef}
        component={NavLink}
        to={link.to}
        variant="nav"
        underline="none"
        tabIndex={isFocusable ? 0 : -1}
        onFocus={onFocus}
        onClick={onNavigate}
        sx={[styles.navLink, isOpen && styles.open]}
      >
        {link.label}
      </Link>
      <Popper
        open={isOpen}
        anchorEl={anchorEl}
        placement="bottom-start"
        disablePortal
        keepMounted
        sx={styles.popper}
      >
        <NavigationMenu sections={link.sections} isOpen={isOpen} onNavigate={onNavigate} />
      </Popper>
    </Box>
  );
}

function getStyles(theme) {
  return {
    root: {
      display: { xs: 'none', lg: 'block' },
      flex: 1,
      minWidth: 0,
      ml: 2,
      position: 'relative',
    },
    nav: {
      display: 'flex',
      alignItems: 'stretch',
      justifyContent: 'flex-start',
      gap: 2,
      minWidth: 0,
      height: '100%',
    },
    item: {
      display: 'flex',
    },
    navLink: {
      'position': 'relative',
      'display': 'flex',
      'alignItems': 'center',
      'px': 0.75,
      'color': theme.palette.text.secondary,
      'whiteSpace': 'nowrap',
      'transition': theme.transitions.create('color'),
      '&:hover': {
        color: theme.palette.text.primary,
      },
      '&:focus-visible': {
        color: theme.palette.text.primary,
        textDecoration: 'underline',
        outline: 'none',
      },
      // NavLink adds the active class on the link's route and any page under it.
      '&.active': {
        color: theme.tokens.colors.navigationActive,
        textShadow: theme.tokens.shadows.textGlow,
      },
    },
    open: {
      color: theme.palette.text.primary,
    },
    // Padding rather than an offset, so the gap under the link still counts as the item.
    popper: {
      zIndex: theme.zIndex.appBar,
      pt: 1,
    },
  };
}
