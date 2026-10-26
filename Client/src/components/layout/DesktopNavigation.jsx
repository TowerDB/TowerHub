import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown';
import { Box, Button, ClickAwayListener, Link, Paper, Popper } from '@mui/material';
import { Link as RouterLink, useLocation } from 'react-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useTheme } from '../../utilities/hooks/useTheme';
import { useDelayedHover } from '../../utilities/hooks/useDelayedHover';
import { navigationSections } from './navigation';
import { NavigationLinks } from './NavigationLinks';

export function DesktopNavigation({ eternals = [] }) {
  const theme = useTheme();
  const styles = getStyles(theme);
  const { pathname } = useLocation();
  const [openMenu, setOpenMenu] = useState(null);
  const anchorRefs = useRef(new Map());
  const triggerRefs = useRef(new Map());
  const menuItemRefs = useRef(new Map());
  const focusFirstOnOpen = useRef(false);
  const openByPointer = useCallback((key, anchor) => {
    focusFirstOnOpen.current = false;
    setOpenMenu({ key, anchor });
  }, []);
  const closeByPointer = useCallback(() => setOpenMenu(null), []);
  const hover = useDelayedHover(openByPointer, closeByPointer);
  const setMenuItemRef = useCallback(
    (key, element) => setElementRef(menuItemRefs, key, element),
    [],
  );

  useEffect(() => {
    if (openMenu && focusFirstOnOpen.current) {
      menuItemRefs.current.values().next().value?.focus();
      focusFirstOnOpen.current = false;
    }
  }, [openMenu]);

  function closeMenu(restoreFocus = false) {
    hover.clear();
    if (restoreFocus) {
      triggerRefs.current.get(openMenu?.key)?.focus();
    }
    setOpenMenu(null);
  }

  function toggleMenu(event, key) {
    event.preventDefault();
    hover.clear();
    if (openMenu?.key === key) {
      closeMenu();
    }
    else {
      focusFirstOnOpen.current = true;
      setOpenMenu({ key, anchor: anchorRefs.current.get(key) });
    }
  }

  function handleMenuKeyDown(event) {
    if (event.key === 'Escape') {
      event.preventDefault();
      closeMenu(true);
    }
    else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      const links = [...menuItemRefs.current.values()];
      const index = links.indexOf(document.activeElement);
      if (links.length > 0) {
        event.preventDefault();
        const nextIndex = event.key === 'ArrowDown'
          ? (index + 1 + links.length) % links.length
          : (index - 1 + links.length) % links.length;
        links[nextIndex].focus();
      }
    }
  }

  function isActive(section) {
    return pathname === section.to || pathname.startsWith(`${section.to}/`)
      || (section.key === 'wiki' && pathname.startsWith('/items/'))
      || (section.key === 'wiki' && pathname === '/items');
  }

  const currentMenu = navigationSections.find((section) => section.key === openMenu?.key);

  return (
    <ClickAwayListener onClickAway={() => closeMenu()}>
      <Box sx={styles.root}>
        <Box component="nav" aria-label="Primary navigation" sx={styles.nav}>
          {
            navigationSections.map((section) => {
              const active = isActive(section);
              const expanded = openMenu?.key === section.key;

              return (
                <Box
                  key={section.key}
                  sx={styles.navItem}
                  ref={(element) => setElementRef(anchorRefs, section.key, element)}
                  onMouseEnter={(event) => hover.enter(section.key, event.currentTarget)}
                  onMouseLeave={hover.leave}
                >
                  <Link
                    component={RouterLink}
                    to={section.to}
                    underline="none"
                    aria-current={active ? 'page' : undefined}
                    sx={[styles.navLink, active && styles.activeLink]}
                    onClick={() => closeMenu()}
                  >
                    {section.label}
                  </Link>
                  <Button
                    aria-label={`Open ${section.label} menu`}
                    aria-haspopup="menu"
                    aria-expanded={expanded}
                    aria-controls={expanded ? 'primary-navigation-menu' : undefined}
                    ref={(element) => setElementRef(triggerRefs, section.key, element)}
                    onClick={(event) => toggleMenu(event, section.key)}
                    onKeyDown={(event) => {
                      if (event.key === 'ArrowDown') {
                        toggleMenu(event, section.key);
                      }
                    }}
                    sx={styles.caret}
                  >
                    <KeyboardArrowDownIcon fontSize="small" />
                  </Button>
                </Box>
              );
            })
          }
        </Box>
        {
          currentMenu && (
            <Popper
              open
              anchorEl={openMenu.anchor}
              placement="bottom-start"
              disablePortal
              sx={styles.popper}
              onMouseEnter={hover.cancelClose}
              onMouseLeave={hover.leave}
            >
              <Paper
                id="primary-navigation-menu"
                role="menu"
                aria-label={`${currentMenu.label} menu`}
                onKeyDown={handleMenuKeyDown}
                sx={styles.panel}
              >
                <NavigationLinks
                  sections={currentMenu.sections}
                  eternals={eternals}
                  menu
                  setMenuItemRef={setMenuItemRef}
                  onNavigate={() => closeMenu()}
                />
                <Link
                  component={RouterLink}
                  to={currentMenu.to}
                  role="menuitem"
                  underline="none"
                  ref={(element) => setElementRef(menuItemRefs, 'browse', element)}
                  onClick={() => closeMenu()}
                  sx={styles.allLink}
                >
                  Browse {currentMenu.label}
                </Link>
              </Paper>
            </Popper>
          )
        }
      </Box>
    </ClickAwayListener>
  );
}

function getStyles(theme) {
  return {
    root: {
      display: { xs: 'none', lg: 'block' },
      flex: 1,
      minWidth: 0,
      position: 'relative',
    },
    nav: {
      display: 'flex',
      alignItems: 'stretch',
      justifyContent: 'center',
      minWidth: 0,
      height: '100%',
    },
    navItem: {
      display: 'flex',
      alignItems: 'stretch',
      position: 'relative',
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
    },
    activeLink: {
      'color': theme.tokens.colors.navigationActive,
      '&::after': {
        content: '""',
        position: 'absolute',
        left: theme.spacing(0.75),
        right: theme.spacing(0.75),
        bottom: 0,
        height: theme.spacing(0.25),
        bgcolor: theme.tokens.colors.navigationActive,
        boxShadow: theme.tokens.shadows.glowSm,
      },
    },
    caret: {
      minWidth: theme.spacing(4),
      minHeight: theme.spacing(5.5),
      px: 0,
      color: theme.palette.text.secondary,
    },
    popper: {
      zIndex: theme.zIndex.appBar + 1,
      mt: 1,
    },
    panel: {
      width: theme.spacing(70),
      maxWidth: `calc(100vw - ${theme.spacing(4)})`,
      p: 2,
      border: `1px solid ${theme.palette.divider}`,
      borderRadius: theme.tokens.radius.md,
      bgcolor: theme.palette.background.paper,
      boxShadow: theme.tokens.shadows.panel,
    },
    allLink: {
      display: 'flex',
      justifyContent: 'flex-end',
      gap: 1,
      mt: 1.5,
      pt: 1,
      borderTop: `1px solid ${theme.palette.divider}`,
      color: theme.tokens.colors.navigationActive,
    },
  };
}

function setElementRef(refs, key, element) {
  if (element) {
    refs.current.set(key, element);
  }
  else {
    refs.current.delete(key);
  }
}
