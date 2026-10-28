import { Box, Typography } from '@mui/material';
import { getSetBonusIcon } from '../../utilities/game/gameArt';
import { useTheme } from '../../utilities/hooks/useTheme';

export function SetBonus({
  eternalSlug,
  name,
  description,
  before,
  after,
  component = 'div',
  headingComponent = 'h3',
  sx,
}) {
  const theme = useTheme();
  const styles = getStyles(theme);
  const iconUrl = getSetBonusIcon(eternalSlug);

  return (
    <Box component={component} sx={[styles.root, sx]}>
      <Typography variant="overline" component={headingComponent}>
        {iconUrl && <Box component="img" src={iconUrl} alt="" sx={styles.icon} />}
        {before}
        <Box component="span" sx={styles.name}>{name}</Box>
        {after}
      </Typography>
      <Typography variant="body2">{description}</Typography>
    </Box>
  );
}

function getStyles(theme) {
  return {
    // The gold rule down its left side is its own element, so a page can animate it.
    root: {
      'position': 'relative',
      'pl': 1.5,
      '&::before': {
        content: '""',
        position: 'absolute',
        top: 0,
        bottom: 0,
        left: 0,
        width: '2px',
        bgcolor: theme.palette.secondary.main,
      },
    },
    icon: {
      height: '1.25em',
      width: 'auto',
      mr: 0.75,
      verticalAlign: 'text-bottom',
    },
    name: {
      color: theme.palette.secondary.main,
    },
  };
}
