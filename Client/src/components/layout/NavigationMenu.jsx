import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import { Box, Divider, Link, Skeleton, Tooltip, Typography } from '@mui/material';
import { Fragment, useImperativeHandle, useRef, useState } from 'react';
import { Link as RouterLink } from 'react-router';
import { useApi } from '../../utilities/hooks/useApi';
import { useTheme } from '../../utilities/hooks/useTheme';
import { IconTile } from '../items/IconTile';

// ref.focusFirst() focuses the first link, for a menu opened from the keyboard. onExit is called
// when the keyboard leaves the menu, by Escape or Up from the top of a column. A section has its
// links, isLoading while they come from elsewhere, or load to fetch them the first time the menu
// opens; count is how many rows a loading section holds.
export function NavigationMenu({ ref, sections, isOpen, onNavigate, onExit }) {
  const theme = useTheme();
  const styles = getStyles(theme);
  const [hasOpened, setHasOpened] = useState(isOpen);
  // Each section's links by row, for the arrow keys. Coming soon links register nothing.
  const linkRefs = useRef([]);

  if (isOpen && !hasOpened) {
    setHasOpened(true);
  }

  useImperativeHandle(ref, () => ({
    focusFirst() {
      getColumns(linkRefs.current)[0]?.[0]?.focus();
    },
  }), []);

  function registerLink(column, row) {
    return (element) => {
      linkRefs.current[column] ??= [];
      linkRefs.current[column][row] = element;
    };
  }

  // Up and Down stay in a column; Left and Right go to the nearest row of the next column.
  function handleKeyDown(event) {
    const columns = getColumns(linkRefs.current);
    const column = columns.findIndex((links) => links.includes(event.target));
    const row = columns[column]?.indexOf(event.target);
    const nearestRow = (links) => links?.[Math.min(row, links.length - 1)];
    const targets = {
      ArrowDown: columns[column]?.[row + 1],
      ArrowUp: columns[column]?.[row - 1],
      ArrowRight: nearestRow(columns[column + 1]),
      ArrowLeft: nearestRow(columns[column - 1]),
    };

    if (event.key === 'Escape' || (event.key === 'ArrowUp' && row === 0)) {
      event.preventDefault();
      onExit();
    }
    else if (column !== -1 && event.key in targets) {
      event.preventDefault();
      targets[event.key]?.focus();
    }
  }

  return (
    <Box onKeyDown={handleKeyDown} sx={styles.root}>
      {
        sections.map((section, index) => (
          <Fragment key={index}>
            {index > 0 && <Divider orientation="vertical" flexItem sx={styles.divider} />}
            <Box sx={styles.section(index)}>
              {
                section.title && (
                  <Typography variant="overline" component="p" sx={styles.title}>
                    {section.title}
                  </Typography>
                )
              }
              {
                section.isLoading
                  ? <LinkSkeletons count={section.count} />
                  : section.links
                    ? section.links.map((link, linkIndex) => (
                        <MenuLink
                          key={linkIndex}
                          link={link}
                          linkRef={registerLink(index, linkIndex)}
                          onNavigate={onNavigate}
                        />
                      ))
                    : hasOpened
                      ? (
                          <LoadedLinks
                            section={section}
                            registerLink={(row) => registerLink(index, row)}
                            onNavigate={onNavigate}
                          />
                        )
                      : null
              }
            </Box>
          </Fragment>
        ))
      }
    </Box>
  );
}

// Closes the gaps coming soon links leave, and drops sections with no links, such as one still
// loading.
function getColumns(linkRefs) {
  return linkRefs
    .map((links) => links.filter(Boolean))
    .filter((links) => links.length > 0);
}

// A failed load leaves the section empty, since its error already shows a toast.
function LoadedLinks({ section, registerLink, onNavigate }) {
  const { data: links, isLoading } = useApi(section.load);

  return isLoading
    ? <LinkSkeletons count={section.count} />
    : links
      ? links.map((link, index) => (
          <MenuLink key={index} link={link} linkRef={registerLink(index)} onNavigate={onNavigate} />
        ))
      : null;
}

function LinkSkeletons({ count }) {
  const theme = useTheme();
  const styles = getStyles(theme);

  return (
    <Box role="progressbar" aria-label="Loading links" sx={styles.skeleton}>
      {
        Array.from({ length: count }, (_, index) => (
          <Box key={index} sx={styles.skeletonRow}>
            <Skeleton variant="rectangular" sx={styles.skeletonIcon} />
            <Skeleton variant="text" sx={styles.skeletonLabel} />
          </Box>
        ))
      }
    </Box>
  );
}

// A link to another site opens in a new tab. A coming soon one can't be followed, so it takes no
// linkRef and the arrow keys pass over it.
function MenuLink({ link, linkRef, onNavigate }) {
  const theme = useTheme();
  const styles = getStyles(theme);
  const linkProps = link.isComingSoon
    ? { 'component': 'span', 'aria-disabled': true }
    : link.to.startsWith('http')
      ? { ref: linkRef, href: link.to, target: '_blank', rel: 'noopener noreferrer', onClick: onNavigate }
      : { ref: linkRef, component: RouterLink, to: link.to, onClick: onNavigate };

  return (
    <Tooltip title={link.isComingSoon ? 'Coming soon' : ''} placement="bottom" followCursor>
      <Link {...linkProps} variant="body1" underline="none" sx={[styles.link, link.isComingSoon && styles.disabled]}>
        {
          link.startAdornment && (
            <Box component="span" sx={styles.startAdornment}>{link.startAdornment}</Box>
          )
        }
        {link.icon && <IconTile src={link.icon} aspectRatio="1" zoom={link.iconZoom} />}
        <Box component="span" sx={styles.label}>{link.label}</Box>
        {link.isComingSoon && <InfoOutlinedIcon fontSize="inherit" sx={styles.comingSoon} />}
        {
          link.endAdornment && (
            <Box component="span" sx={styles.endAdornment}>{link.endAdornment}</Box>
          )
        }
      </Link>
    </Tooltip>
  );
}

function getStyles(theme) {
  const { keyframes, duration, easing, stagger } = theme.tokens.motion;
  const row = {
    display: 'flex',
    alignItems: 'center',
    gap: 1.5,
    minHeight: theme.spacing(6),
    px: 2,
    py: 0.5,
  };

  return {
    // Drops in as it opens, with a short accent over its top border.
    root: {
      'position': 'relative',
      'display': 'flex',
      'p': 1,
      'bgcolor': theme.palette.background.paper,
      'border': `1px solid ${theme.palette.divider}`,
      'borderRadius': theme.tokens.radius.lg,
      'boxShadow': theme.tokens.shadows.panel,
      'animation': `${keyframes.drop} ${duration.short}ms ${easing.enter} both`,
      '&::before': {
        content: '""',
        position: 'absolute',
        top: '-1px',
        left: theme.spacing(2),
        width: theme.spacing(5),
        height: theme.spacing(0.25),
        bgcolor: theme.palette.primary.main,
      },
    },
    divider: {
      mx: 1,
    },
    // The columns fade in one after another as the menu drops in.
    section: (order) => ({
      display: 'flex',
      flexDirection: 'column',
      gap: 0.5,
      minWidth: theme.spacing(26),
      maxWidth: theme.spacing(36),
      animation: `${keyframes.fade} ${duration.short}ms ${easing.enter} ${order * stagger}ms both`,
    }),
    title: {
      px: 2,
      py: 0.5,
    },
    link: {
      ...row,
      'color': theme.palette.text.primary,
      'fontWeight': 500,
      'transition': theme.transitions.create(['color', 'background-color']),
      'borderRadius': 1,
      '&:hover, &:focus-visible': {
        color: theme.palette.primary.light,
        bgcolor: theme.palette.action.hover,
      },
    },
    // Not a link, so it takes no hover; the gold info icon keeps its full color to stand out.
    disabled: {
      'color': theme.palette.text.muted,
      'cursor': 'default',
      '&:hover, &:focus-visible': {
        color: theme.palette.text.muted,
        bgcolor: 'transparent',
      },
    },
    comingSoon: {
      flexShrink: 0,
      color: theme.palette.secondary.main,
    },
    // A start adornment, such as a rank, stands out in the accent color; an end one stays muted.
    startAdornment: {
      display: 'flex',
      justifyContent: 'center',
      flexShrink: 0,
      minWidth: theme.spacing(1.5),
      color: theme.palette.primary.main,
      fontWeight: 700,
    },
    label: {
      flex: 1,
      minWidth: 0,
      overflow: 'hidden',
      textOverflow: 'ellipsis',
      whiteSpace: 'nowrap',
    },
    endAdornment: {
      display: 'flex',
      flexShrink: 0,
      color: theme.palette.text.muted,
    },
    skeleton: {
      display: 'flex',
      flexDirection: 'column',
      gap: 0.5,
    },
    skeletonRow: {
      ...row,
      typography: 'body1',
    },
    skeletonIcon: {
      flexShrink: 0,
      width: theme.spacing(6),
      height: theme.spacing(6),
      borderRadius: theme.tokens.radius.sm,
    },
    skeletonLabel: {
      flex: 1,
    },
  };
}
