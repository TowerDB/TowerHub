import { Box, Skeleton, Typography } from '@mui/material';
import { useState } from 'react';
import { ShowcaseRow } from '../items/ShowcaseRow';
import { CardSkeleton } from '../skeletons/CardSkeleton';
import { useInView } from '../../utilities/hooks/useInView';
import { usePreloadedVideos } from '../../utilities/hooks/usePreloadedVideos';
import { useTheme } from '../../utilities/hooks/useTheme';
import { entrance } from '../../utilities/theme/motion';

export function Loadout({ groups, isLoading, skeletonCount = 5 }) {
  const theme = useTheme();
  const [revealRef, isRevealed] = useInView();
  const styles = getStyles(theme, isRevealed);
  const [selection, setSelection] = useState({ key: null, direction: 0 });
  const entries = isLoading ? [] : groups.flatMap((group) => group.entries);
  const selected = entries.find((entry) => entry.key === selection.key) ?? entries[0];
  const playableUrls = usePreloadedVideos(
    entries.map((entry) => entry.videoUrl).filter(Boolean),
    selected?.videoUrl,
  );
  const playableUrl = playableUrls[selected?.videoUrl];

  function select(entry) {
    if (entry !== selected) {
      setSelection({
        key: entry.key,
        direction: Math.sign(entries.indexOf(entry) - entries.indexOf(selected)),
      });
    }
  }

  // With nothing selectable, which includes a failed load, the whole section is left out.
  return isLoading
    ? <LoadoutSkeleton count={skeletonCount} />
    : selected
      ? (
          <Box component="section" ref={revealRef} aria-labelledby="loadout-heading">
            <Typography variant="h2" id="loadout-heading" sx={[styles.heading, styles.reveal(0)]}>
              Loadout
            </Typography>
            <Box sx={styles.groups}>
              {
                groups.map((group, groupIndex) => (
                  <LoadoutGroup
                    key={group.label ?? groupIndex}
                    group={group}
                    entries={entries}
                    selected={selected}
                    isRevealed={isRevealed}
                    onSelect={select}
                  />
                ))
              }
            </Box>
            <Box
              key={selected.key}
              sx={
                selection.key
                  ? styles.swap(selection.direction)
                  : styles.reveal(entries.length + 1)
              }
            >
              <ShowcaseRow
                videoUrl={playableUrl}
                hidesVideo={selected.hidesVideo}
                isLoading={Boolean(selected.videoUrl) && !playableUrl}
              >
                {selected.Card}
              </ShowcaseRow>
            </Box>
          </Box>
        )
      : null;
}

function LoadoutGroup({ group, entries, selected, isRevealed, onSelect }) {
  const theme = useTheme();
  const styles = getStyles(theme, isRevealed);

  return (
    <Box sx={styles.group}>
      {
        group.label && (
          <Typography variant="overline" component="h3" sx={styles.reveal(0)}>
            {group.label}
          </Typography>
        )
      }
      <Box sx={styles.icons}>
        {
          group.entries.map((entry) => (
            <Box
              component="button"
              type="button"
              key={entry.key}
              aria-label={entry.name}
              aria-pressed={entry === selected}
              onClick={() => onSelect(entry)}
              sx={[
                styles.icon,
                styles.reveal(entries.indexOf(entry) + 1),
                entry === selected && styles.selectedIcon,
              ]}
            >
              {entry.iconUrl && <Box component="img" src={entry.iconUrl} alt="" sx={styles.iconImage} />}
            </Box>
          ))
        }
      </Box>
    </Box>
  );
}

function LoadoutSkeleton({ count }) {
  const theme = useTheme();
  const styles = getStyles(theme);

  return (
    <Box role="progressbar" aria-label="Loading loadout">
      <Typography variant="h2" sx={styles.heading}>Loadout</Typography>
      <Box sx={[styles.icons, styles.skeletonIcons]}>
        {
          Array.from({ length: count }, (_, index) => (
            <Skeleton key={index} variant="rectangular" sx={styles.iconSkeleton} />
          ))
        }
      </Box>
      <ShowcaseRow isLoading>
        <CardSkeleton lines={6} />
      </ShowcaseRow>
    </Box>
  );
}

function getStyles(theme, isRevealed) {
  const { keyframes, duration, easing } = theme.tokens.motion;

  return {
    // Hidden until the loadout scrolls into view, then each part rises in its turn.
    reveal: (order) => (isRevealed ? entrance(theme, order) : { opacity: 0 }),
    // In from the side the selection moved toward. No farther than the gutter, so it never pokes
    // past the screen's edge.
    swap: (direction) => ({
      '--slide-from': theme.spacing(direction * theme.tokens.layout.gutter.xs),
      'animation': `${keyframes.slide} ${duration.short}ms ${easing.enter} both`,
    }),
    heading: {
      mb: { xs: 2, md: 3 },
    },
    // Groups sit side by side, wrapping onto a new line when they run out of room.
    groups: {
      display: 'flex',
      flexWrap: 'wrap',
      columnGap: 4,
      rowGap: 2,
      mb: 1.5,
    },
    group: {
      display: 'flex',
      flexDirection: 'column',
      gap: 1,
    },
    icons: {
      display: 'flex',
      flexWrap: 'wrap',
      gap: 1.5,
    },
    skeletonIcons: {
      mb: 1.5,
    },
    icon: {
      'position': 'relative',
      'display': 'flex',
      'alignItems': 'center',
      'justifyContent': 'center',
      'width': theme.spacing(8),
      'height': theme.spacing(8),
      'p': 0.75,
      'bgcolor': theme.palette.background.paper,
      'border': `1px solid ${theme.palette.divider}`,
      'borderRadius': theme.tokens.radius.sm,
      'cursor': 'pointer',
      'transition': theme.transitions.create(['border-color', 'box-shadow', 'scale']),
      '&:hover, &:focus-visible': {
        borderColor: theme.palette.primary.main,
      },
      '&:hover img, &:focus-visible img': {
        scale: '1.1',
      },
      '&:active': {
        scale: '0.92',
      },
    },
    // The ring spreads out from the icon as it's chosen.
    selectedIcon: {
      'borderColor': theme.palette.primary.main,
      'boxShadow': theme.tokens.shadows.glowMd,
      '&::after': {
        content: '""',
        position: 'absolute',
        inset: 0,
        border: `1px solid ${theme.palette.primary.main}`,
        borderRadius: 'inherit',
        boxShadow: theme.tokens.shadows.glowMd,
        pointerEvents: 'none',
        animation: `${keyframes.ping} ${duration.enter}ms ${easing.enter} both`,
      },
    },
    iconImage: {
      maxWidth: '100%',
      maxHeight: '100%',
      objectFit: 'contain',
      transition: theme.transitions.create('scale'),
    },
    iconSkeleton: {
      width: theme.spacing(8),
      height: theme.spacing(8),
      borderRadius: theme.tokens.radius.sm,
    },
  };
}
