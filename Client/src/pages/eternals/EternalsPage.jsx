import { Box, Typography } from '@mui/material';
import { EternalGrid } from '../../components/eternals/EternalGrid';
import { PageMeta } from '../../components/layout/PageMeta';
import { useAppContext } from '../../utilities/hooks/useAppContext';

export function EternalsPage() {
  const styles = getStyles();
  const { eternals, isLoading } = useAppContext();

  // Out of rotation goes last. The API sorts by name, and filtering keeps that order in each group.
  const ordered = eternals && [
    ...eternals.filter((eternal) => eternal.isActive),
    ...eternals.filter((eternal) => !eternal.isActive),
  ];

  return (
    <Box component="section" aria-labelledby="eternals-heading">
      <PageMeta
        title="Eternals"
        description="Every eternal in Arkheron, with their lore, set bonuses, items and abilities."
      />
      <Typography variant="h1" id="eternals-heading" sx={styles.heading}>Eternals</Typography>
      <EternalGrid isLoading={isLoading} eternals={ordered} />
    </Box>
  );
}

function getStyles() {
  return {
    heading: {
      mb: { xs: 2, md: 3 },
    },
  };
}
