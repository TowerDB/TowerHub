import { Box, Link, Typography } from '@mui/material';
import { useEffect, useState } from 'react';
import { useActiveHeading } from '../../utilities/hooks/useActiveHeading';
import { useTheme } from '../../utilities/hooks/useTheme';
import markerImage from '../../assets/ui/vertical-ornament.webp';
// `headingRefs` is the ref the guide's rendered headings register their elements in.
export function TableOfContents({ headings, headingRefs }) {
  const theme = useTheme();
  const styles = getStyles(theme);
  const [pinnedId, setPinnedId] = useState(null);
  const scrolledId = useActiveHeading(headings, headingRefs);
  const activeId = pinnedId ?? scrolledId;

  // A clicked section stays selected, even one too near the end to scroll to the rail, until the
  // reader scrolls on their own.
  useEffect(() => {
    if (pinnedId === null) {
      return undefined;
    }

    function release() {
      setPinnedId(null);
    }

    const events = ['wheel', 'touchmove', 'keydown'];
    events.forEach((name) => window.addEventListener(name, release, { passive: true }));

    return () => {
      events.forEach((name) => window.removeEventListener(name, release));
    };
  }, [pinnedId]);

  function scrollTo(event, id) {
    event.preventDefault();
    setPinnedId(id);
    headingRefs.current.get(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  return (
    <Box sx={styles.track}>
      <Box component="nav" aria-labelledby="contents-title" sx={styles.root}>
        <Typography variant="overline" component="h2" id="contents-title" sx={styles.title}>
          Contents
        </Typography>
        <Box component="ol" sx={styles.list}>
          {
            headings.map(({ id, title }) => (
              <li key={id}>
                <Link
                  href={`#${id}`}
                  onClick={(event) => scrollTo(event, id)}
                  sx={[styles.link, id === activeId && styles.activeLink]}
                >
                  <Box component="span" sx={styles.linkText}>{title}</Box>
                </Link>
              </li>
            ))
          }
        </Box>
      </Box>
    </Box>
  );
}

function getStyles(theme) {
  const width = 25;
  const gap = 6;
  // The page container's width plus the contents on both sides, so it only hangs where it fits.
  const hangsFrom = theme.tokens.layout.maxWidth + 2 * (parseFloat(theme.spacing(width + gap)));
  const { railTop, railMinTop } = theme.tokens.layout;
  const restsAt = `max(${theme.spacing(railMinTop)}, ${railTop * 100}dvh)`;
  const ease = {
    duration: theme.transitions.duration.short,
    easing: theme.transitions.easing.easeOut,
  };

  return {
    // Beside the text from md up; in the empty space left of the page where there is room.
    track: {
      flexShrink: 0,
      width: { md: theme.spacing(width) },
      [`@media (min-width: ${hangsFrom}px)`]: {
        position: 'absolute',
        top: 0,
        bottom: 0,
        right: '100%',
        mr: gap,
      },
    },
    // Sticky, as the page's entrance animation would make fixed follow the page. A list too long
    // for the screen scrolls by itself.
    root: {
      'position': { md: 'sticky' },
      'top': { md: restsAt },
      'maxHeight': { md: `calc(100dvh - ${restsAt} - ${theme.spacing(2)})` },
      'overflowY': { md: 'auto' },
      // A list too long for the screen still scrolls, just without a bar.
      'scrollbarWidth': 'none',
      '&::-webkit-scrollbar': { display: 'none' },
      // A card above the text on a phone, a plain rail beside it from md up.
      'p': { xs: 2, md: 0 },
      'border': { xs: `1px solid ${theme.tokens.colors.border}`, md: 'none' },
      'borderRadius': theme.tokens.radius.lg,
      'bgcolor': { xs: theme.palette.background.paper, md: 'transparent' },
    },
    title: {
      color: theme.palette.primary.main,
    },
    list: {
      display: 'flex',
      flexDirection: 'column',
      gap: 1.5,
      m: 0,
      mt: 1,
      p: 0,
      pl: { md: 2 },
      listStyle: 'none',
      borderLeft: { md: `1px solid ${theme.tokens.colors.border}` },
    },
    // The bar sits on the list's line, and the padding is what the text glides into, so neither
    // gives the rail anything to scroll sideways.
    link: {
      'position': 'relative',
      'display': 'inline-flex',
      'alignItems': 'center',
      'minHeight': theme.spacing(theme.tokens.layout.buttonHeight),
      'pr': 1,
      'overflowWrap': 'anywhere',
      'color': theme.palette.text.secondary,
      'textDecoration': 'none',
      'transition': theme.transitions.create('color', ease),
      '&::before': {
        content: '""',
        position: 'absolute',
        top: 0,
        bottom: 0,
        left: { xs: -1, md: -2 },
        width: theme.spacing(0.25),
        bgcolor: 'currentColor',
        scale: '1 0',
        transition: theme.transitions.create('scale', ease),
      },
      '&:hover, &:focus-visible': {
        'color': theme.palette.primary.main,
        '&::before': {
          scale: '1 1',
        },
        '& > span': {
          translate: `${theme.spacing(0.5)} 0`,
        },
      },
    },
    activeLink: {
      'color': theme.palette.secondary.main,
      '&::before': {
        scale: '1 1',
        // The marker is art centred on the list's line, not a bar.
        translate: '-50% 0',
        width: theme.spacing(1.5),
        bgcolor: 'transparent',
        backgroundImage: `url(${markerImage})`,
        backgroundSize: 'contain',
        backgroundRepeat: 'no-repeat',
        backgroundPosition: 'center',
      },
      '& > span': {
        translate: `${theme.spacing(1)} 0`,
      },
    },
    linkText: {
      transition: theme.transitions.create('translate', ease),
    },
  };
}
