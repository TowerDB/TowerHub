import { Box, Typography } from '@mui/material';
import useTheme from '../../utilities/hooks/useTheme';
import AbilityDetails from './AbilityDetails';

export default function AbilitySection({ ability }) {
  const theme = useTheme();
  const styles = getStyles(theme);

  return (
    <Box sx={styles.root}>
      <Typography variant="overline" component="h4" sx={styles.name}>{ability.name}</Typography>
      <AbilityDetails ability={ability} />
    </Box>
  );
}

function getStyles(theme) {
  return {
    root: {
      display: 'flex',
      flexDirection: 'column',
      gap: 1,
    },
    name: {
      color: theme.palette.text.secondary,
      lineHeight: 1.5,
    },
  };
}
