import { Box, Skeleton, Typography } from '@mui/material';
import { useState } from 'react';
import { EternalAbilityCard } from '../../components/cards/EternalAbilityCard';
import { ItemCard } from '../../components/cards/ItemCard';
import { ShowcaseRow } from './ShowcaseRow';
import { CardSkeleton } from '../../components/skeletons/CardSkeleton';
import { useInView } from '../../utilities/hooks/useInView';
import { usePreloadedVideos } from '../../utilities/hooks/usePreloadedVideos';
import { useTheme } from '../../utilities/hooks/useTheme';
import { entrance } from '../../utilities/motion';

// Kept as files rather than inlined, so every page's bundle doesn't carry all of them.
const itemIcons = import.meta.glob('../../assets/items/*/icon.webp', {
  eager: true,
  import: 'default',
  query: '?no-inline',
});
const abilityIcons = import.meta.glob('../../assets/eternals/*/ability.webp', {
  eager: true,
  import: 'default',
  query: '?no-inline',
});
const itemVideos = import.meta.glob('../../assets/items/*/video.mp4', {
  eager: true,
  import: 'default',
  query: '?no-inline',
});
const abilityVideo = import.meta.glob('../../assets/eternals/*/video.mp4', {
  eager: true,
  import: 'default',
  query: '?no-inline',
});

const skeletonCount = 5;
const slotOrder = ['Crown', 'Amulet', 'Ability', 'Weapon'];

export function Loadout({ ability, items, eternalSlug, isLoading }) {
  const theme = useTheme();
  const [revealRef, isRevealed] = useInView();
  const styles = getStyles(theme, isRevealed);
  // The direction is which way along the icons the selection last moved: 1 right, -1 left.
  const [selection, setSelection] = useState({ key: null, direction: 0 });
  const entries = isLoading ? [] : getEntries(ability, items, eternalSlug);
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
    ? <LoadoutSkeleton />
    : selected
      ? (
          <Box component="section" ref={revealRef} aria-labelledby="loadout-heading">
            <Typography variant="h2" id="loadout-heading" sx={[styles.heading, styles.reveal(0)]}>
              Loadout
            </Typography>
            <Box sx={styles.icons}>
              {
                entries.map((entry, index) => (
                  <Box
                    component="button"
                    type="button"
                    key={entry.key}
                    aria-label={entry.name}
                    aria-pressed={entry === selected}
                    onClick={() => select(entry)}
                    sx={[
                      styles.icon,
                      styles.reveal(index + 1),
                      entry === selected && styles.selectedIcon,
                    ]}
                  >
                    {entry.iconUrl && <Box component="img" src={entry.iconUrl} alt="" sx={styles.iconImage} />}
                  </Box>
                ))
              }
            </Box>
            {/* Keyed, so each selection's card and video play their entrance. */}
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
                isLoading={Boolean(selected.videoUrl) && !playableUrl}
              >
                {selected.Card}
              </ShowcaseRow>
            </Box>
          </Box>
        )
      : null;
}

function getEntries(ability, items, eternalSlug) {
  const entries = (items ?? []).map((item) => ({
    key: item.slug,
    slot: item.slot,
    name: item.name,
    iconUrl: itemIcons[`../../assets/items/${item.slug}/icon.webp`],
    videoUrl: itemVideos[`../../assets/items/${item.slug}/video.mp4`],
    Card: <ItemCard item={item} />,
  }));

  if (ability) {
    entries.push({
      key: 'ability',
      slot: 'Ability',
      name: ability.name,
      iconUrl: abilityIcons[`../../assets/eternals/${eternalSlug}/ability.webp`],
      videoUrl: abilityVideo[`../../assets/eternals/${eternalSlug}/video.mp4`],
      Card: <EternalAbilityCard ability={ability} eternalSlug={eternalSlug} />,
    });
  }

  return entries.sort((first, second) => (
    slotOrder.indexOf(first.slot) - slotOrder.indexOf(second.slot)
  ));
}

function LoadoutSkeleton() {
  const theme = useTheme();
  const styles = getStyles(theme);

  return (
    <Box role="progressbar" aria-label="Loading loadout">
      <Typography variant="h2" sx={styles.heading}>Loadout</Typography>
      <Box sx={styles.icons}>
        {
          Array.from({ length: skeletonCount }, (_, index) => (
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
    icons: {
      display: 'flex',
      flexWrap: 'wrap',
      gap: 1.5,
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
