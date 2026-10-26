import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown';
import { Box, Button, ClickAwayListener, Link, Paper, Popper } from '@mui/material';
import { Link as RouterLink, useLocation } from 'react-router';
import { useEffect, useRef, useState } from 'react';
import { useTheme } from '../../utilities/hooks/useTheme';
import { navigationSections } from './navigation';
import { NavigationLinks } from './NavigationLinks';

const hoverOpenDelay = 150;
const hoverCloseDelay = 300;

export function DesktopNavigation({ eternals = [] }) {
  const theme = useTheme();
  const styles = getStyles(theme);
  const { pathname } = useLocation();
  const [openMenu, setOpenMenu] = useState(null);
  const panelRef = useRef(null);
  const openTimer = useRef(null);
  const closeTimer = useRef(null);
  const focusFirstOnOpen = useRef(false);

  useEffect(() => {
    if (openMenu && focusFirstOnOpen.current) {
      panelRef.current?.querySelector('[role="menuitem"]')?.focus();
      focusFirstOnOpen.current = false;
    }
  }, [openMenu]);

  useEffect(() => () => {
    window.clearTimeout(openTimer.current);
    window.clearTimeout(closeTimer.current);
  }, []);

  function clearTimers() {
    window.clearTimeout(openTimer.current);
    window.clearTimeout(closeTimer.current);
  }

  function closeMenu(restoreFocus = false) {
    clearTimers();
    if (restoreFocus) {
      openMenu?.anchor?.querySelector('button')?.focus();
    }
    setOpenMenu(null);
  }

  function openByPointer(key, anchor) {
    clearTimers();
    openTimer.current = window.setTimeout(() => {
      focusFirstOnOpen.current = false;
      setOpenMenu({ key, anchor });
    }, hoverOpenDelay);
  }

  function scheduleClose() {
    window.clearTimeout(openTimer.current);
    window.clearTimeout(closeTimer.current);
    closeTimer.current = window.setTimeout(() => setOpenMenu(null), hoverCloseDelay);
  }

  function toggleMenu(event, key, anchor) {
    event.preventDefault();
    clearTimers();
    if (openMenu?.key === key) {
      closeMenu();
    }
    else {
      focusFirstOnOpen.current = true;
      setOpenMenu({ key, anchor });
    }
  }

  function handleMenuKeyDown(event) {
    if (event.key === 'Escape') {
      event.preventDefault();
      closeMenu(true);
    }
    else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      const links = [...(panelRef.current?.querySelectorAll('[role="menuitem"]') ?? [])];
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
                  onMouseEnter={(event) => openByPointer(section.key, event.currentTarget)}
                  onMouseLeave={scheduleClose}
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
                    onClick={(event) => (
                      toggleMenu(event, section.key, event.currentTarget.parentElement)
                    )}
                    onKeyDown={(event) => {
                      if (event.key === 'ArrowDown') {
                        toggleMenu(event, section.key, event.currentTarget.parentElement);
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
              onMouseEnter={clearTimers}
              onMouseLeave={scheduleClose}
            >
              <Paper
                ref={panelRef}
                id="primary-navigation-menu"
                role="menu"
                aria-label={`${currentMenu.label} menu`}
                onKeyDown={handleMenuKeyDown}
                sx={styles.panel}
              >
                <NavigationLinks
                  groups={currentMenu.groups}
                  eternals={eternals}
                  menu
                  onNavigate={() => closeMenu()}
                />
                <Link
                  component={RouterLink}
                  to={currentMenu.to}
                  role="menuitem"
                  underline="none"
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
