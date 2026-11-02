import { Box, Card, Typography } from '@mui/material';
import { alpha, lighten } from '@mui/material/styles';
import { useInView } from '../../utilities/hooks/useInView';
import { useTheme } from '../../utilities/hooks/useTheme';
import { entrance } from '../../utilities/theme/motion';
import { SectionHubPage } from '../hubs/SectionHubPage';
import { monsterEntries, monsterKinds } from './monsters';

// Art is looked up by file name. Vite needs the glob spelled out at build time.
const images = import.meta.glob('../../assets/monsters/*.webp', {
  eager: true,
  import: 'default',
  query: '?no-inline',
});

const monsters = monsterEntries.map((entry) => ({
  ...entry,
  image: images[`../../assets/monsters/${entry.file}.webp`],
}));

const kinds = Object.keys(monsterKinds).map((kind) => ({
  name: kind,
  lore: monsterKinds[kind],
  monsters: monsters.filter((monster) => monster.kind === kind),
}));

export function MonstersPage() {
  const theme = useTheme();
  const styles = getStyles(theme);

  return (
    <SectionHubPage title="Monsters" description="Every monster you will encounter in the tower.">
      <Box sx={styles.list}>
        {kinds.map((kind) => (
          <Card key={kind.name} component="section" aria-labelledby={`kind-${kind.name}`} sx={styles.card}>
            <Box sx={styles.lore}>
              <Typography variant="h3" id={`kind-${kind.name}`}>{kind.name}s</Typography>
              <Typography sx={styles.loreBody}>{kind.lore}</Typography>
            </Box>
            <Box sx={styles.monsters}>
              {kind.monsters.map((monster, index) => (
                <MonsterSection key={monster.name} monster={monster} index={index} />
              ))}
            </Box>
          </Card>
        ))}
      </Box>
    </SectionHubPage>
  );
}

function MonsterSection({ monster, index }) {
  const theme = useTheme();
  const [revealRef, isRevealed] = useInView();
  const styles = getStyles(theme, isRevealed, theme.tokens.monsterColors[monster.file]);

  return (
    <Box component="article" ref={revealRef} aria-labelledby={`monster-${monster.file}`} sx={styles.section(index)}>
      <Box sx={styles.frame(index)}>
        <Box sx={styles.art(index)}>
          <Box component="img" src={monster.image} alt="" loading="lazy" sx={styles.image} />
        </Box>
      </Box>
      <Box sx={styles.text}>
        <Typography variant="h2" component="h4" id={`monster-${monster.file}`} sx={styles.reveal(1)}>{monster.name}</Typography>
        <Typography variant="h5" component="p" sx={[styles.tagline, styles.reveal(2)]}>{monster.tagline}</Typography>
        <Typography sx={[styles.tactics, styles.reveal(3)]}>{monster.tactics}</Typography>
        <Box sx={[styles.callout, styles.reveal(4)]}>
          <Typography variant="h6" component="h5" sx={styles.calloutTitle}>How to deal with it</Typography>
          <Typography variant="body2" sx={styles.calloutBody}>{monster.counter}</Typography>
        </Box>
      </Box>
    </Box>
  );
}

function getStyles(theme, isRevealed, color = theme.palette.primary.main) {
  const { keyframes, duration, easing } = theme.tokens.motion;
  // The raw colors are too dark for text on this background, as with Destroyer's purple.
  const textColor = alpha(lighten(color, 0.4), 0.75);

  return {
    reveal: (order) => (isRevealed ? entrance(theme, order) : { opacity: 0 }),
    list: {
      display: 'flex',
      flexDirection: 'column',
      gap: { xs: 3, md: 4 },
      pb: { xs: 3, md: 5 },
    },
    card: {
      display: 'grid',
      gap: { xs: 6, md: 8 },
      p: { xs: 2, md: 5 },
      // Room for the last monster's art, which scales past its box.
      pb: { md: 9 },
    },
    lore: {
      display: 'grid',
      gap: 1,
      maxWidth: theme.tokens.layout.readingWidth,
    },
    loreBody: {
      color: theme.palette.text.muted,
      fontStyle: 'italic',
    },
    monsters: {
      display: 'flex',
      flexDirection: 'column',
      gap: { xs: 8, md: 12 },
    },
    // Every other monster flips to the right. The art sits at the outer edge and spills
    // toward the text.
    section: (order) => ({
      display: 'flex',
      flexDirection: { xs: 'column', md: order % 2 === 0 ? 'row' : 'row-reverse' },
      alignItems: { md: 'center' },
      gap: { xs: 3, md: 6 },
    }),
    frame: (order) => ({
      display: 'flex',
      justifyContent: { xs: 'center', md: order % 2 === 0 ? 'flex-start' : 'flex-end' },
      flex: { md: '0 0 30%' },
      minWidth: 0,
    }),
    // Sized to the image, so the glow centers on the art rather than its column.
    // Slides in from its outer edge on wide screens, and only fades on phones, where it's stacked.
    art: (order) => ({
      'position': 'relative',
      'flex': 'none',
      'maxWidth': { xs: '100%', md: 'none' },
      // Grows from its outer edge, so it spills over the gap and into the text's side
      // without leaving the page.
      'scale': { md: 1.3 },
      'transformOrigin': { md: order % 2 === 0 ? 'left center' : 'right center' },
      '--slide-from': { xs: '0px', md: order % 2 === 0 ? theme.spacing(-8) : theme.spacing(8) },
      ...(isRevealed
        ? { animation: `${keyframes.slide} ${duration.enter}ms ${easing.enter} both` }
        : { opacity: 0 }),
      // The glow is wider than the art so it reads as light in the room, not an outline.
      '&::before': {
        content: '""',
        position: 'absolute',
        inset: { xs: '-10%', md: '-20%' },
        background: `radial-gradient(closest-side, ${alpha(color, 0.1)}, transparent)`,
        pointerEvents: 'none',
      },
    }),
    image: {
      position: 'relative',
      display: 'block',
      maxWidth: '100%',
      height: 'auto',
      pointerEvents: 'none',
    },
    // Above the art, which spills into this column.
    text: {
      position: 'relative',
      display: 'grid',
      gap: 1.5,
      flex: '1 1 0',
      minWidth: 0,
      maxWidth: theme.tokens.layout.readingWidth,
    },
    tagline: {
      color: textColor,
    },
    tactics: {
      color: theme.palette.text.secondary,
    },
    callout: {
      display: 'grid',
      gap: 0.5,
      mt: 1,
      px: 2,
      py: 1.5,
      borderLeft: 2,
      borderColor: color,
      borderRadius: theme.tokens.radius.sm,
      bgcolor: alpha(color, 0.08),
    },
    calloutTitle: {
      color: textColor,
    },
    calloutBody: {
      color: theme.palette.text.secondary,
    },
  };
}
