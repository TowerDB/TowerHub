import { Box, Typography } from '@mui/material';
import AbilityDetails from './AbilityDetails';

export default function AbilitySection({ ability }) {
  const styles = getStyles();

  return (
    <Box sx={styles.root}>
      <Typography variant="overline" component="h4">{ability.name}</Typography>
      <AbilityDetails ability={ability} />
    </Box>
  );
}

function getStyles() {
  return {
    root: {
      display: 'flex',
      flexDirection: 'column',
      gap: 1,
    },
  };
}
