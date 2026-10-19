import { Box, Typography } from '@mui/material';
import { getUpgrades, toNumeral } from '../../utilities/abilityLevels';
import useTheme from '../../utilities/hooks/useTheme';
import AbilitySection from '../abilities/AbilitySection';
import Card from './Card';
import CardSection from './CardSection';

// Kept as files rather than inlined, so every page's bundle doesn't carry all of them.
const icons = import.meta.glob('../../assets/items/*/icon.webp', {
  eager: true,
  import: 'default',
  query: '?no-inline',
});

export default function ItemCard({ item, eternalName }) {
  const theme = useTheme();
  const styles = getStyles(theme);
  const iconUrl = icons[`../../assets/items/${item.slug}/icon.webp`];
  const upgrades = getUpgrades(item.abilities);
  // Only a weapon, with two abilities, needs to say which one an upgrade is for.
  const namesAbilities = item.abilities.length > 1;

  return (
    <Card
      id={`item-${item.slug}`}
      iconUrl={iconUrl}
      subtitle={item.slot}
      accent={eternalName}
      title={item.name}
    >
      {
        item.lore && (
          <CardSection>
            <Typography variant="body2" sx={styles.lore}>{item.lore}</Typography>
          </CardSection>
        )
      }
      {
        item.abilities.map((ability) => (
          <CardSection key={ability.name}>
            <AbilitySection ability={ability} />
          </CardSection>
        ))
      }
      {
        upgrades.length > 0 && (
          <CardSection>
            <Typography variant="overline" component="h4" sx={styles.heading}>Upgrades</Typography>
            <Box component="ul" sx={styles.upgrades}>
              {
                upgrades.map((upgrade) => (
                  <Box component="li" key={`${upgrade.level}-${upgrade.abilityName}-${upgrade.text}`} sx={styles.upgrade}>
                    <Box component="span" aria-hidden="true" sx={[styles.level, styles.levelColors[upgrade.level]]}>
                      {toNumeral(upgrade.level)}
                    </Box>
                    <Typography variant="body2" component="span">
                      {/* Some upgrades call out abilities by name */}
                      {namesAbilities && <Box component="span" sx={styles.abilityName}>{upgrade.abilityName}: </Box>}
                      {upgrade.text}
                    </Typography>
                  </Box>
                ))
              }
            </Box>
          </CardSection>
        )
      }
    </Card>
  );
}

function getStyles(theme) {
  return {
    lore: {
      color: theme.palette.text.secondary,
      fontStyle: 'italic',
    },
    heading: {
      color: theme.palette.text.secondary,
      lineHeight: 1.5,
    },
    upgrades: {
      display: 'flex',
      flexDirection: 'column',
      gap: 0.5,
      m: 0,
      p: 0,
      listStyle: 'none',
    },
    upgrade: {
      display: 'flex',
      alignItems: 'baseline',
      gap: 1,
    },
    // Wide enough for "III", so the text after every numeral lines up.
    level: {
      flexShrink: 0,
      minWidth: theme.spacing(3),
      fontFamily: theme.tokens.fonts.heading,
      fontWeight: 700,
    },
    levelColors: {
      2: { color: theme.tokens.levelColors[2] },
      3: { color: theme.tokens.levelColors[3] },
    },
    abilityName: {
      fontWeight: 600,
    },
  };
}
