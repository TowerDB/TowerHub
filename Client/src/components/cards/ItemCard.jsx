import { Link, Typography } from '@mui/material';
import { Link as RouterLink } from 'react-router';
import { getItemIcon } from '../../utilities/gameArt';
import { useTheme } from '../../utilities/hooks/useTheme';
import { ItemAbilities } from '../items/ItemAbilities';
import { Card } from './Card';
import { CardSection } from './CardSection';

export function ItemCard({ item, eternalName }) {
  const theme = useTheme();
  const styles = getStyles(theme);
  const iconUrl = getItemIcon(item.slug);

  return (
    <Card
      id={`item-${item.slug}`}
      iconUrl={iconUrl}
      subtitle={item.slot}
      accent={eternalName}
      Title={(
        <Link component={RouterLink} to={`/items/${item.slug}`} underline="hover">
          {item.name}
        </Link>
      )}
    >
      {
        item.lore && (
          <CardSection>
            <Typography variant="body2" sx={styles.lore}>{item.lore}</Typography>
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
  };
}
