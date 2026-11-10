import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import { Box, Link, Popper } from '@mui/material';
import { NavLink } from 'react-router';
import { useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { useAppContext } from '../../utilities/hooks/useAppContext';
import { useArrowFocus } from '../../utilities/hooks/useArrowFocus';
import { useHoverDelay } from '../../utilities/hooks/useHoverDelay';
import { useTheme } from '../../utilities/hooks/useTheme';
import { NavigationMenu } from './NavigationMenu';
import { navigationLinks } from './navigation';

export function DesktopNavigation() {
  const theme = useTheme();
  const styles = getStyles(theme);
  const arrowFocus = useArrowFocus(navigationLinks.length);
  const menuRefs = useRef([]);
  // Keyed by each link's address, so only one menu is ever open.
  const menu = useHoverDelay();

  // Enter still follows the link, so Down and Space open its menu.
  function handleKeyDown(event, index) {
    if (event.key === 'ArrowDown' || event.key === ' ') {
      event.preventDefault();
      // A closed menu is hidden and can't take focus, so it's shown before focusing.
      flushSync(() => menu.open(navigationLinks[index].to));
      menuRefs.current[index]?.focusFirst();
    }
    else {
      arrowFocus.handleKeyDown(event, index);
    }
  }

  function exitMenu(index) {
    menu.close();
    arrowFocus.focus(index);
  }

  return (
    <Box sx={styles.root}>
      <Box component="nav" aria-label="Primary navigation" sx={styles.nav}>
        {
          navigationLinks.map((link, index) => (
            <NavigationItem
              key={link.to}
              link={link}
              linkProps={arrowFocus.getItemProps(index)}
              menuRef={(handle) => {
                menuRefs.current[index] = handle;
              }}
              isOpen={menu.active === link.to}
              onKeyDown={(event) => handleKeyDown(event, index)}
              onEnter={() => menu.enter(link.to)}
              onLeave={menu.leave}
              onClose={menu.close}
              onExit={() => exitMenu(index)}
            />
          ))
        }
      </Box>
    </Box>
  );
}

// The menu sits inside the item, so the pointer stays on the item while it moves into the menu.
// It stays mounted once rendered, keeping what it has loaded. linkProps come from useArrowFocus.
function NavigationItem({
  link,
  linkProps,
  menuRef,
  isOpen,
  onKeyDown,
  onEnter,
  onLeave,
  onClose,
  onExit,
}) {
  const theme = useTheme();
  const styles = getStyles(theme);
  const [anchorEl, setAnchorEl] = useState(null);
  const game = useAppContext();
  const sections = link.getSections ? link.getSections(game) : link.sections;

  // Closes once focus moves to anything outside the item. A click on the menu's background
  // moves focus to nothing, which keeps it open.
  function handleBlur(event) {
    if (isOpen && event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) {
      onClose();
    }
  }

  return (
    <Box
      ref={setAnchorEl}
      onMouseEnter={onEnter}
      onMouseLeave={onLeave}
      onBlur={handleBlur}
      sx={styles.item}
    >
      <Link
        {...linkProps}
        component={NavLink}
        to={link.to}
        variant="nav"
        underline="none"
        onKeyDown={onKeyDown}
        onClick={onClose}
        sx={[styles.navLink, isOpen && styles.open]}
      >
        {link.label}
        <ExpandMoreIcon fontSize="small" sx={[styles.caret, isOpen && styles.caretOpen]} />
      </Link>
      <Popper
        open={isOpen}
        anchorEl={anchorEl}
        placement="bottom-start"
        disablePortal
        keepMounted
        sx={styles.popper}
      >
        <NavigationMenu
          ref={menuRef}
          sections={sections}
          isOpen={isOpen}
          onNavigate={onClose}
          onExit={onExit}
        />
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
    // Turns over while the menu is open.
    caret: {
      transition: theme.transitions.create('rotate'),
    },
    caretOpen: {
      rotate: '180deg',
    },
    // Padding rather than an offset, so the gap under the link still counts as the item.
    popper: {
      zIndex: theme.zIndex.appBar,
      pt: 1,
    },
  };
}
