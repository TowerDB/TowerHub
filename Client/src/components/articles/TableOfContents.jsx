import { useRef } from 'react';
import { Box, Link, Typography } from '@mui/material';
import { useFollowScroll } from '../../utilities/hooks/useFollowScroll';
import { useTheme } from '../../utilities/hooks/useTheme';

// `headingRefs` is the ref the guide's rendered headings register their elements in.
export function TableOfContents({ headings, headingRefs }) {
  const theme = useTheme();
  const styles = getStyles(theme);
  const trackRef = useRef(null);
  const navRef = useRef(null);

  useFollowScroll(trackRef, navRef);

  function scrollTo(event, id) {
    event.preventDefault();
    headingRefs.current.get(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  return (
    <Box ref={trackRef} sx={styles.track}>
      <Box ref={navRef} component="nav" aria-labelledby="contents-title" sx={styles.root}>
        <Typography variant="overline" component="h2" id="contents-title" sx={styles.title}>
          Contents
        </Typography>
        <Box component="ol" sx={styles.list}>
          {
            headings.map(({ id, title }) => (
              <li key={id}>
                <Link href={`#${id}`} onClick={(event) => scrollTo(event, id)} sx={styles.link}>
                  {title}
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
  const width = 24;
  const gap = 6;
  // The page container's width plus the contents on both sides, so it only hangs where it fits.
  const hangsFrom = theme.tokens.layout.maxWidth + 2 * (parseFloat(theme.spacing(width + gap)));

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
    root: {
      transition: theme.transitions.create('translate', {
        duration: theme.transitions.duration.complex,
        easing: theme.transitions.easing.easeOut,
      }),
      // A card above the text on a phone, a plain rail beside it from md up.
      p: { xs: 2, md: 0 },
      border: { xs: `1px solid ${theme.tokens.colors.border}`, md: 'none' },
      borderRadius: theme.tokens.radius.lg,
      bgcolor: { xs: theme.palette.background.paper, md: 'transparent' },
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
    link: {
      'display': 'inline-flex',
      'alignItems': 'center',
      'minHeight': theme.spacing(theme.tokens.layout.buttonHeight),
      'overflowWrap': 'anywhere',
      'color': theme.palette.text.secondary,
      'textDecoration': 'none',
      '&:hover': {
        color: theme.palette.primary.main,
      },
    },
  };
}
