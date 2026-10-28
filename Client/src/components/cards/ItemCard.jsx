import { Typography } from '@mui/material';
import { getItemIcon } from '../../utilities/game/gameArt';
import { useTheme } from '../../utilities/hooks/useTheme';
import { EternalLink } from '../links/EternalLink';
import { ItemAbilities } from '../items/ItemAbilities';
import { ItemLink } from '../links/ItemLink';
import { ObsoleteChip } from '../chips/ObsoleteChip';
import { Card } from './Card';
import { CardSection } from './CardSection';

export function ItemCard({ item, eternalName, isRemoved = false }) {
  const theme = useTheme();
  const styles = getStyles(theme);
  const iconUrl = getItemIcon(item.slug);

  return (
    <Card
      id={`item-${item.slug}`}
      iconUrl={iconUrl}
      subtitle={item.slot}
      accent={eternalName && item.eternalSlug && <EternalLink slug={item.eternalSlug} name={eternalName} color="inherit" />}
      Tags={isRemoved && <ObsoleteChip Details="This item has been removed from the game." />}
      Title={<ItemLink slug={item.slug} name={item.name} isRemoved={isRemoved} />}
    >
      {
        item.lore && (
          <CardSection>
            <Typography variant="body2" sx={styles.lore}>{item.lore}</Typography>
          </CardSection>
        )
      }
      {
        item.abilities.length === 0 && item.description && (
          <CardSection>
            <Typography variant="body2" sx={styles.description}>{item.description}</Typography>
          </CardSection>
        )
      }
      <ItemAbilities item={item} />
    </Card>
  );
}

function getStyles(theme) {
  return {
    lore: {
      color: theme.palette.text.secondary,
      fontStyle: 'italic',
    },
    description: {
      color: theme.palette.text.secondary,
    },
  };
}
