import { Box, Skeleton, Stack, Typography } from '@mui/material';
import { useParams } from 'react-router';
import Loadout from './Loadout';
import PageMeta from '../../components/PageMeta';
import useEternal from '../../utilities/hooks/useEternal';
import useTheme from '../../utilities/hooks/useTheme';

// Kept as files rather than inlined, so every page's bundle doesn't carry all of them.
const auras = import.meta.glob('../../assets/eternals/*/aura.webp', {
  eager: true,
  import: 'default',
  query: '?no-inline',
});
const setBonusIcons = import.meta.glob('../../assets/eternals/*/setbonus.webp', {
  eager: true,
  import: 'default',
});
const keyarts = import.meta.glob('../../assets/eternals/*/keyart.webp', { eager: true, import: 'default' });
const smallKeyarts = import.meta.glob('../../assets/eternals/*/keyart-small.webp', {
  eager: true,
  import: 'default',
});

// How wide the key art shows, so phones can take the 1200px file. 1150px is 85% of the widest
// content area.
const keyartSizes = '(min-width: 900px) min(85vw, 1150px), 94vw';

export default function EternalPage() {
  const theme = useTheme();
  const styles = getStyles(theme);
  const { slug } = useParams();
  const { data: eternal, isLoading } = useEternal(slug);
  // The art needs only the slug, so it loads alongside the API call rather than after it.
  const auraUrl = auras[`../../assets/eternals/${slug}/aura.webp`];
  const keyartUrl = keyarts[`../../assets/eternals/${slug}/keyart.webp`];
  const smallKeyartUrl = smallKeyarts[`../../assets/eternals/${slug}/keyart-small.webp`];
  const setBonusIconUrl = setBonusIcons[`../../assets/eternals/${slug}/setbonus.webp`];
  // The lore makes each eternal's description unique, and the rest names what people search for.
  const description = eternal
    ? `${eternal.name}, ${eternal.title}: set bonus, items and abilities. ${eternal.description}`
    : undefined;

  return (
    <Stack sx={styles.root}>
      <PageMeta title={eternal?.name} description={description} />
      <Box component="section" aria-labelledby="eternal-name" sx={styles.spotlight}>
        {auraUrl && <Box component="img" src={auraUrl} alt="" sx={styles.backdrop} />}
        {
          keyartUrl && (
            <Box
              component="img"
              src={keyartUrl}
              srcSet={`${smallKeyartUrl} 1200w, ${keyartUrl} 2400w`}
              sizes={keyartSizes}
              alt=""
              fetchPriority="high"
              sx={styles.keyart}
            />
          )
        }
        <Box sx={styles.overlay}>
          {isLoading && <SpotlightTextSkeleton />}
          {
            eternal && (
              <>
                <Typography variant="h1" id="eternal-name">{eternal.name}</Typography>
                <Typography variant="h4" component="p" sx={styles.title}>{eternal.title}</Typography>
                <Typography sx={styles.description}>{eternal.description}</Typography>
                <Box sx={styles.setBonus}>
                  <Typography variant="overline" component="h2">
                    {
                      setBonusIconUrl && (
                        <Box component="img" src={setBonusIconUrl} alt="" sx={styles.setBonusIcon} />
                      )
                    }
                    Set bonus <Box component="span" aria-hidden="true">-</Box>{' '}
                    <Box component="span" sx={styles.setBonusName}>{eternal.setBonusName}</Box>
                  </Typography>
                  <Typography variant="body2">
                    {eternal.setBonusDescription}
                  </Typography>
                </Box>
              </>
            )
          }
        </Box>
      </Box>
      <Loadout
        isLoading={isLoading}
        ability={eternal?.ability}
        items={eternal?.items}
        eternalSlug={slug}
      />
    </Stack>
  );
}

function SpotlightTextSkeleton() {
  const theme = useTheme();
  const styles = getStyles(theme);

  return (
    <Box role="progressbar" aria-label="Loading eternal">
      <Skeleton variant="text" sx={styles.nameSkeleton} />
      <Skeleton variant="text" sx={styles.titleSkeleton} />
      {
        Array.from({ length: 4 }, (_, index) => (
          <Skeleton key={index} variant="text" sx={styles.descriptionSkeleton} />
        ))
      }
      <Box sx={styles.setBonus}>
        <Skeleton variant="text" sx={styles.setBonusHeadingSkeleton} />
        <Skeleton variant="text" sx={styles.setBonusSkeleton} />
      </Box>
    </Box>
  );
}

// The height of the screen below the header and the page's top padding.
// Used for key art spacing
function belowHeader(theme, headerHeight, pageY) {
  return `calc(100dvh - ${headerHeight}px - ${theme.spacing(pageY)})`;
}

function getStyles(theme) {
  const { headerHeight, pageY } = theme.tokens.layout;

  return {
    root: {
      gap: theme.tokens.layout.sectionGap,
    },
    // Phones put the text under the art, overlapping its bottom edge. Wider screens lay the text
    // over the art's left side, with the art right of center. It fills the rest of the first
    // screen, so the next section starts below the fold rather than peeking up from the bottom.
    spotlight: {
      display: 'grid',
      alignItems: 'center',
      alignContent: { xs: 'start', md: 'normal' },
      minHeight: {
        xs: belowHeader(theme, headerHeight.xs, pageY.xs),
        sm: belowHeader(theme, headerHeight.sm, pageY.xs),
        md: belowHeader(theme, headerHeight.sm, pageY.md),
      },
    },
    // Fixed to the viewport. zIndex -1 puts it behind the header, content and footer, but still
    // above the body's own background.
    backdrop: {
      position: 'fixed',
      inset: 0,
      zIndex: -1,
      width: '100%',
      height: '100%',
      objectFit: 'cover',
      opacity: 0.3,
      pointerEvents: 'none',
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
    // Full width rather than sized to its content, which the loading skeleton doesn't have.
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
    },
    title: {
      color: theme.palette.secondary.main,
    },
    description: {
      color: theme.palette.text.secondary,
    },
    setBonus: {
      mt: 1,
      pl: 1.5,
      borderLeft: `2px solid ${theme.palette.secondary.main}`,
    },
    setBonusIcon: {
      height: '1.25em',
      width: 'auto',
      mr: 0.75,
      verticalAlign: 'text-bottom',
    },
    setBonusName: {
      color: theme.palette.secondary.main,
    },
    nameSkeleton: {
      typography: 'h1',
      width: '60%',
    },
    titleSkeleton: {
      typography: 'h4',
      width: '45%',
    },
    descriptionSkeleton: {
      typography: 'body1',
    },
    setBonusHeadingSkeleton: {
      typography: 'overline',
      width: '40%',
    },
    setBonusSkeleton: {
      typography: 'body2',
      width: '70%',
    },
  };
}
