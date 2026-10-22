import { Box, Typography } from '@mui/material';
import { EternalGrid } from '../../components/eternals/EternalGrid';
import { PageMeta } from '../../components/PageMeta';
import { api } from '../../utilities/api';
import { useApi } from '../../utilities/hooks/useApi';

export function EternalsPage() {
  const styles = getStyles();
  const { data: eternals, isLoading } = useApi(api.eternals.list);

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
