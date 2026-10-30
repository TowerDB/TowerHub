import { Box } from '@mui/material';
import { MechanicChip } from '../chips/MechanicChip';

export function ItemMechanics({ mechanics }) {
  return (
    <Box component="ul" sx={styles.root}>
      {mechanics.map((mechanic) => <MechanicChip key={mechanic.name} mechanic={mechanic} />)}
    </Box>
  );
}

const styles = {
  root: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: 0.5,
    m: 0,
    p: 0,
    listStyle: 'none',
  },
};
