import { Alert, Box, Stack, Typography } from '@mui/material';
import { useState } from 'react';
import { useParams } from 'react-router';
import { EternalAbilityCard } from '../../components/cards/EternalAbilityCard';
import { Changelog } from '../../components/changelog/Changelog';
import { Feed } from '../../components/feed/Feed';
import { Loadout } from '../../components/loadout/Loadout';
import { PageMeta } from '../../components/layout/PageMeta';
import { SetBonus } from '../../components/eternals/SetBonus';
import { api } from '../../utilities/api/api';
import { useAppContext } from '../../utilities/hooks/useAppContext';
import { getItemEntry } from '../../utilities/game/loadout';
import { useTheme } from '../../utilities/hooks/useTheme';
import { entrance } from '../../utilities/theme/motion';
import { NotFoundPage } from '../errors/NotFoundPage';
import {
  getAbilityIcon,
  getAbilityVideo,
  getAura,
  getKeyart,
  getSmallKeyart,
} from '../../utilities/game/gameArt';

// How wide the key art shows, so phones can take the 1200px file. 1150px is 85% of the widest
// content area.
const keyartSizes = '(min-width: 900px) min(85vw, 1150px), 94vw';
const slotOrder = ['Crown', 'Amulet', 'Ability', 'Weapon'];
const feedSize = 4;
// Phones and tablets show fewer, so the feed stays short.
const compactFeedSize = 3;

export function EternalPage() {
  const theme = useTheme();
  const styles = getStyles(theme);
  const { slug } = useParams();
  const { eternals, items, isLoading } = useAppContext();
  const eternal = eternals?.find((candidate) => candidate.slug === slug);
  const eternalItems = items?.filter((candidate) => candidate.eternalSlug === slug);
  const [loadedKeyartUrl, setLoadedKeyartUrl] = useState(null);
  // The art needs only the slug, so it shows before the game data has loaded.
  const auraUrl = getAura(slug);
  const keyartUrl = getKeyart(slug);
  const smallKeyartUrl = getSmallKeyart(slug);
  const isKeyartLoaded = loadedKeyartUrl === keyartUrl;
  // The lore makes each eternal's description unique, and the rest names what people search for.
  const description = eternal
    ? `${eternal.name}, ${eternal.title}: set bonus, items and abilities. ${eternal.description}`
    : undefined;

  return eternals && !eternal
    ? <NotFoundPage />
    : (
        <Stack sx={styles.root}>
          <PageMeta title={eternal?.name} description={description} />
          <Box component="section" aria-labelledby="eternal-name" sx={styles.spotlight}>
            {auraUrl && <Box component="img" src={auraUrl} alt="" fetchPriority="high" sx={styles.backdrop} />}
            {
              keyartUrl && (
                <Box
                  component="img"
                  src={keyartUrl}
                  srcSet={`${smallKeyartUrl} 1200w, ${keyartUrl} 2400w`}
                  sizes={keyartSizes}
                  alt=""
                  fetchPriority="high"
                  onLoad={() => setLoadedKeyartUrl(keyartUrl)}
                  sx={[styles.keyart, isKeyartLoaded ? styles.keyartEntrance : styles.unloaded]}
                />
              )
            }
            {
              eternal && (
                <Box sx={styles.overlay}>
                  <Typography variant="h1" id="eternal-name" sx={styles.name}>{eternal.name}</Typography>
                  <Typography variant="h4" component="p" sx={styles.title}>{eternal.title}</Typography>
                  <Typography sx={styles.description}>{eternal.description}</Typography>
                  <SetBonus
                    eternalSlug={slug}
                    name={eternal.setBonusName}
                    description={eternal.setBonusDescription}
                    before={<>Set bonus <Box component="span" aria-hidden="true">-</Box>{' '}</>}
                    headingComponent="h2"
                    sx={styles.setBonus}
                  />
                  {
                    !eternal.isActive && (
                      <Box sx={styles.status}>
                        <Alert severity="warning">
                          {eternal.name} is currently out of rotation.
                        </Alert>
                      </Box>
                    )
                  }
                </Box>
              )
            }
          </Box>
          <Loadout
            isLoading={isLoading}
            groups={[{ entries: getLoadoutEntries(eternal?.ability, eternalItems, slug) }]}
          />
          {
            eternal && (
              <>
                <Feed
                  key={`builds-${slug}`}
                  title="Builds"
                  to={`/builds?eternal=${encodeURIComponent(slug)}`}
                  count={feedSize}
                  compactCount={compactFeedSize}
                  initialSort="trending"
                  loadingLabel="Loading builds"
                  list={(query, signal) => api.builds.list({ ...query, eternal: slug }, signal)}
                  getKey={(build) => build.id}
                  getCard={(build) => ({ build })}
                  kind="build"
                />
                <Changelog key={slug} load={(signal) => api.eternals.changelog(slug, signal)} />
              </>
            )
          }
        </Stack>
      );
}

// The eternal's items and core ability, in the order the game shows them.
function getLoadoutEntries(ability, items, eternalSlug) {
  const entries = (items ?? []).map((item) => ({ ...getItemEntry(item), slot: item.slot }));

  if (ability) {
    entries.push({
      key: 'ability',
      slot: 'Ability',
      name: ability.name,
      iconUrl: getAbilityIcon(eternalSlug),
      videoUrl: getAbilityVideo(eternalSlug),
      Card: <EternalAbilityCard ability={ability} eternalSlug={eternalSlug} />,
    });
  }

  return entries.sort((first, second) => (
    slotOrder.indexOf(first.slot) - slotOrder.indexOf(second.slot)
  ));
}

// The height of the screen below the header and the page's top padding.
// Used for key art spacing
function belowHeader(theme, headerHeight, pageY) {
  return `calc(100dvh - ${headerHeight}px - ${theme.spacing(pageY)})`;
}

function getStyles(theme) {
  const { headerHeight, pageY } = theme.tokens.layout;
  const { keyframes, duration, easing, stagger } = theme.tokens.motion;

  return {
    root: {
      gap: theme.tokens.layout.sectionGap,
    },
    // Phones put the text under the art, overlapping its bottom edge, and take only the height they
    // need. Wider screens lay the text over the art's left side, with the art right of center. It
    // fills the rest of the first screen, so the next section starts below the fold rather than
    // peeking up from the bottom.
    spotlight: {
      display: 'grid',
      alignItems: 'center',
      alignContent: { xs: 'start', md: 'normal' },
      minHeight: { md: belowHeader(theme, headerHeight.sm, pageY.md) },
    },
    // Fixed to the viewport. zIndex -1 puts it behind the header, content and footer, but still
    // above the body's own background. Nothing around it may animate transform, translate, scale
    // or filter, which would pin it to that element instead of the viewport.
    backdrop: {
      position: 'fixed',
      inset: 0,
      zIndex: -1,
      width: '100%',
      height: '100%',
      objectFit: 'cover',
      opacity: 0.3,
      pointerEvents: 'none',
      animation: `${keyframes.fade} ${duration.long}ms ${easing.enter} both`,
    },
    // Narrower than the content area and aligned to its right edge, which moves it right of center.
    keyart: {
      gridArea: '1 / 1',
      justifySelf: 'end',
      width: { xs: '94%', md: '85%' },
      height: 'auto',
      maxHeight: { md: '80dvh' },
      objectFit: 'contain',
    },
    // Hidden until it has loaded, so it arrives whole rather than drawing in as it downloads.
    unloaded: {
      opacity: 0,
    },
    keyartEntrance: {
      animation: `${keyframes.focus} ${duration.long}ms ${easing.enter} both`,
    },
    overlay: {
      gridArea: { xs: '2 / 1', md: '1 / 1' },
      justifySelf: 'start',
      display: 'flex',
      flexDirection: 'column',
      gap: 1,
      width: '100%',
      maxWidth: { md: '50%', lg: '42%' },
      mt: { xs: -4, md: 0 },
      p: { md: 5 },
      background: { md: theme.tokens.gradients.spotlightScrim },
      textShadow: theme.tokens.shadows.textOnArt,
      animation: `${keyframes.fade} ${duration.enter}ms ${easing.enter} both`,
    },
    // Shrinks to the chip's width instead of stretching across the column.
    status: {
      alignSelf: 'flex-start',
      mt: 1,
      ...entrance(theme, 4),
    },
    name: entrance(theme, 0),
    title: {
      color: theme.palette.secondary.main,
      ...entrance(theme, 1),
    },
    description: {
      color: theme.palette.text.secondary,
      ...entrance(theme, 2),
    },
    // The gold rule draws down once the text has started to rise.
    setBonus: {
      'mt': 1,
      ...entrance(theme, 3),
      '&::before': {
        transformOrigin: 'top',
        animation: `${keyframes.draw} ${duration.enter}ms ${easing.enter} ${5 * stagger}ms both`,
      },
    },
  };
}
