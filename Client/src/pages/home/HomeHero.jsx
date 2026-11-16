import { Box, Container, Link, Typography } from '@mui/material';
import { useId, useState } from 'react';
import bannerSmall from '../../assets/artwork/concept-art-5.webp';
import banner from '../../assets/artwork/hero.webp';
import { useTheme } from '../../utilities/hooks/useTheme';
import { entrance } from '../../utilities/theme/motion';

// Permissions: View Channel, Send Messages, Embed Links, Send Messages in Threads. Slash commands
// need the applications.commands scope.
const botInviteUrl = 'https://discord.com/oauth2/authorize?client_id=1552144984768254083&permissions=274877926400&scope=bot%20applications.commands';

export function HomeHero() {
  const theme = useTheme();
  const styles = getStyles(theme);
  const headingId = useId();
  const [isBannerLoaded, setIsBannerLoaded] = useState(false);

  return (
    <Box component="section" aria-labelledby={headingId} sx={styles.root}>
      <Box
        component="img"
        src={banner}
        srcSet={`${bannerSmall} 1200w, ${banner} 2400w`}
        sizes="100vw"
        alt=""
        fetchPriority="high"
        onLoad={() => setIsBannerLoaded(true)}
        sx={[styles.banner, isBannerLoaded ? styles.bannerEntrance : styles.unloaded]}
      />
      <Container sx={styles.container}>
        <Box sx={styles.content}>
          <Typography variant="overline" component="p" sx={styles.overline}>
            TowerHub · Arkheron community database
          </Typography>
          <Typography variant="display" component="h1" id={headingId} sx={styles.headline}>
            <Box component="span" sx={styles.line}>What you build</Box>
            {' '}
            <Box component="span" sx={styles.line}>
              Is what <Box component="span" sx={styles.accent}>defines you</Box>
            </Box>
          </Typography>
          <Typography sx={styles.summary}>
            Everything Arkheron all in one place. Eternals, items, news, guides and builds, by the
            community, for the community.
          </Typography>
          <Typography variant="body2" sx={styles.bot}>
            Want TowerHub in your discord?{' '}
            <Link href={botInviteUrl} target="_blank" rel="noopener noreferrer">
              Add our bot to your server!
            </Link>
          </Typography>
        </Box>
      </Container>
    </Box>
  );
}

function getStyles(theme) {
  const { keyframes, duration, easing } = theme.tokens.motion;
  const { pageY } = theme.tokens.layout;

  return {
    // Full-bleed: out past the content column to the screen's edges (Layout's main clips the
    // scrollbar that 100vw counts), and up through the page's top padding to meet the header.
    // The body's own background, fixed like it so the two line up, covers Layout's backdrop where
    // the banner fades out.
    root: {
      position: 'relative',
      display: 'flex',
      flexDirection: 'column',
      justifyContent: { md: 'center' },
      minHeight: { md: theme.spacing(43.75), lg: theme.spacing(45.75) },
      mx: 'calc(50% - 50vw)',
      mt: { xs: -pageY.xs, md: -pageY.md },
      bgcolor: theme.palette.background.default,
      backgroundImage: theme.tokens.gradients.page,
      backgroundAttachment: 'fixed',
      borderBottom: `1px solid ${theme.tokens.colors.borderStrong}`,
    },
    // Phones show the whole banner across the top, with the text overlapping its faded bottom.
    // Wider screens give it the right side, from the header to the divider, faded where it reaches
    // under the end of the text.
    banner: {
      display: 'block',
      position: { md: 'absolute' },
      top: 0,
      right: 0,
      width: { xs: '100%', md: '75%' },
      height: { xs: 'auto', md: '100%' },
      // Holds the phone layout's space before the image arrives, so the text doesn't jump down.
      aspectRatio: { xs: '2400 / 1496', md: 'auto' },
      objectFit: 'cover',
      objectPosition: 'center 35%',
      maskImage: theme.tokens.gradients.heroBannerMask,
    },
    // Hidden until it has loaded, so it arrives whole rather than drawing in as it downloads.
    unloaded: {
      opacity: 0,
    },
    bannerEntrance: {
      animation: `${keyframes.focus} ${duration.long}ms ${easing.enter} both`,
    },
    // Positioned, so it paints over the banner.
    container: {
      position: 'relative',
      mt: { xs: -3, md: 0 },
      pb: { xs: pageY.xs, md: 5 },
      pt: { md: 5 },
    },
    content: {
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'flex-start',
      gap: 2,
      maxWidth: { md: '55%', lg: '50%' },
    },
    overline: {
      color: theme.palette.primary.main,
      textShadow: theme.tokens.shadows.textOnArt,
      ...entrance(theme, 0),
    },
    headline: {
      textShadow: theme.tokens.shadows.textOnArt,
      ...entrance(theme, 1),
    },
    line: {
      display: 'block',
    },
    accent: {
      color: theme.palette.primary.main,
    },
    summary: {
      color: theme.palette.text.secondary,
      textShadow: theme.tokens.shadows.textOnArt,
      ...entrance(theme, 2),
    },
    bot: {
      color: theme.palette.text.secondary,
      textShadow: theme.tokens.shadows.textOnArt,
      ...entrance(theme, 3),
    },
  };
}
