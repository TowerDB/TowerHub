import { Box, Skeleton, Typography } from '@mui/material';
import { useState } from 'react';
import EternalAbilityCard from '../../components/cards/EternalAbilityCard';
import ItemCard from '../../components/cards/ItemCard';
import ShowcaseRow from '../../components/ShowcaseRow';
import CardSkeleton from '../../components/skeletons/CardSkeleton';
import usePreloadedVideos from '../../utilities/hooks/usePreloadedVideos';
import useTheme from '../../utilities/hooks/useTheme';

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

export default function Loadout({ ability, items, eternalSlug, isLoading }) {
  const theme = useTheme();
  const styles = getStyles(theme);
  const [selectedKey, setSelectedKey] = useState(null);
  const entries = isLoading ? [] : getEntries(ability, items, eternalSlug);
  const selected = entries.find((entry) => entry.key === selectedKey) ?? entries[0];
  const playableUrls = usePreloadedVideos(
    entries.map((entry) => entry.videoUrl).filter(Boolean),
    selected?.videoUrl,
  );
  const playableUrl = playableUrls[selected?.videoUrl];

  // With nothing selectable, which includes a failed load, the whole section is left out.
  return isLoading
    ? <LoadoutSkeleton />
    : selected
      ? (
          <Box component="section" aria-labelledby="loadout-heading">
            <Typography variant="h2" id="loadout-heading" sx={styles.heading}>Loadout</Typography>
            <Box sx={styles.icons}>
              {
                entries.map((entry) => (
                  <Box
                    component="button"
                    type="button"
                    key={entry.key}
                    aria-label={entry.name}
                    aria-pressed={entry === selected}
                    onClick={() => setSelectedKey(entry.key)}
                    sx={[styles.icon, entry === selected && styles.selectedIcon]}
                  >
                    {entry.iconUrl && <Box component="img" src={entry.iconUrl} alt="" sx={styles.iconImage} />}
                  </Box>
                ))
              }
            </Box>
            <ShowcaseRow
              videoUrl={playableUrl}
              isLoading={Boolean(selected.videoUrl) && !playableUrl}
            >
              {selected.Card}
            </ShowcaseRow>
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

function getStyles(theme) {
  return {
    heading: {
      mb: { xs: 2, md: 3 },
    },
    icons: {
      display: 'flex',
      flexWrap: 'wrap',
      gap: 1.5,
      mb: { xs: 2, md: 3 },
    },
    icon: {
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
      'transition': theme.transitions.create(['border-color', 'box-shadow']),
      '&:hover, &:focus-visible': {
        borderColor: theme.palette.primary.main,
      },
    },
    selectedIcon: {
      borderColor: theme.palette.primary.main,
      boxShadow: theme.tokens.shadows.glowMd,
    },
    iconImage: {
      maxWidth: '100%',
      maxHeight: '100%',
      objectFit: 'contain',
    },
    iconSkeleton: {
      width: theme.spacing(8),
      height: theme.spacing(8),
      borderRadius: theme.tokens.radius.sm,
    },
  };
}
