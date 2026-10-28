import { Box } from '@mui/material';
import { getItemIcon } from '../../utilities/game/gameArt';
import { useTheme } from '../../utilities/hooks/useTheme';

// An item's name beside its icon, as shown in a picker's list.
export function ItemOption({ slug, name }) {
  const theme = useTheme();
  const styles = getStyles(theme);
  const iconUrl = getItemIcon(slug);

  return (
    <>
      {iconUrl && <Box component="img" src={iconUrl} alt="" sx={styles.icon} />}
      {name}
    </>
  );
}

function getStyles(theme) {
  return {
    icon: {
      width: theme.spacing(3),
      height: theme.spacing(3),
      mr: 1.5,
      objectFit: 'contain',
      verticalAlign: 'middle',
    },
  };
}
