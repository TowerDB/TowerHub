import { Box, Link } from '@mui/material';
import { NavLink } from 'react-router';
import { useRef, useState } from 'react';
import { useTheme } from '../../utilities/hooks/useTheme';
import { navigationLinks } from './navigation';

export function DesktopNavigation() {
  const theme = useTheme();
  const styles = getStyles(theme);
  const linkRefs = useRef([]);
  // Only one link is in the Tab order; the arrow keys move between them.
  const [focusIndex, setFocusIndex] = useState(0);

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
            <Link
              key={link.to}
              ref={(element) => {
                linkRefs.current[index] = element;
              }}
              component={NavLink}
              to={link.to}
              variant="nav"
              underline="none"
              tabIndex={index === focusIndex ? 0 : -1}
              onFocus={() => setFocusIndex(index)}
              sx={styles.navLink}
            >
              {link.label}
            </Link>
          ))
        }
      </Box>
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
  };
}
