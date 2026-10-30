import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import { Box, Divider, Link, Skeleton, Tooltip, Typography } from '@mui/material';
import { Fragment, useState } from 'react';
import { Link as RouterLink } from 'react-router';
import { useApi } from '../../utilities/hooks/useApi';
import { useTheme } from '../../utilities/hooks/useTheme';
import { IconTile } from '../items/IconTile';

export function NavigationMenu({ sections, isOpen, onNavigate }) {
  const theme = useTheme();
  const styles = getStyles(theme);
  const [hasOpened, setHasOpened] = useState(isOpen);

  if (isOpen && !hasOpened) {
    setHasOpened(true);
  }

  return (
    <Box sx={styles.root}>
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
                section.links
                  ? section.links.map((link, linkIndex) => (
                      <MenuLink key={linkIndex} link={link} onNavigate={onNavigate} />
                    ))
                  : hasOpened
                    ? <LoadedLinks section={section} onNavigate={onNavigate} />
                    : null
              }
            </Box>
          </Fragment>
        ))
      }
    </Box>
  );
}

// A failed load leaves the section empty, since its error already shows a toast.
function LoadedLinks({ section, onNavigate }) {
  const theme = useTheme();
  const styles = getStyles(theme);
  const { data: links, isLoading } = useApi(section.load);

  return isLoading
    ? (
        <Box role="progressbar" aria-label="Loading links" sx={styles.skeleton}>
          {
            Array.from({ length: section.count }, (_, index) => (
              <Box key={index} sx={styles.skeletonRow}>
                <Skeleton variant="rectangular" sx={styles.skeletonIcon} />
                <Skeleton variant="text" sx={styles.skeletonLabel} />
              </Box>
            ))
          }
        </Box>
      )
    : links
      ? links.map((link, index) => <MenuLink key={index} link={link} onNavigate={onNavigate} />)
      : null;
}

// A link to another site opens in a new tab.
function MenuLink({ link, onNavigate }) {
  const theme = useTheme();
  const styles = getStyles(theme);
  const linkProps = link.isComingSoon
    ? { 'component': 'span', 'aria-disabled': true }
    : link.to.startsWith('http')
      ? { href: link.to, target: '_blank', rel: 'noopener noreferrer', onClick: onNavigate }
      : { component: RouterLink, to: link.to, onClick: onNavigate };

  return (
    <Tooltip title={link.isComingSoon ? 'Coming soon' : ''} placement="bottom" followCursor>
      <Link {...linkProps} variant="body1" underline="none" sx={[styles.link, link.isComingSoon && styles.disabled]}>
        {
          link.startAdornment && (
            <Box component="span" sx={styles.startAdornment}>{link.startAdornment}</Box>
          )
        }
        {link.icon && <IconTile src={link.icon} aspectRatio="1" size={6} isPortrait={link.isPortrait} />}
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
