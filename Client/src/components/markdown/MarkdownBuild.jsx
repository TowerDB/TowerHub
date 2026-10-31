import { Box } from '@mui/material';
import { api } from '../../utilities/api/api';
import { consumableSlots, gearSlots } from '../../utilities/game/builds';
import { useApi } from '../../utilities/hooks/useApi';
import { useTheme } from '../../utilities/hooks/useTheme';
import { BuildCard } from '../builds/BuildCard';
import { BuildCardSkeleton } from '../skeletons/BuildCardSkeleton';

const slots = [...gearSlots, ...consumableSlots];

// An @build:slug in a guide: the build's card. A slug that isn't a build shows as the text typed.
export function MarkdownBuild({ slug, children }) {
  const theme = useTheme();
  const styles = getStyles(theme);
  const { data: build, isLoading } = useApi((signal) => api.builds.get(slug, signal), slug);

  return build
    ? (
        <Box component="span" sx={styles.root}>
          <BuildCard build={{ ...build, items: slots.map(({ key }) => build.loadout[key]) }} />
        </Box>
      )
    : isLoading
      ? (
          <Box component="span" role="progressbar" aria-label="Loading build" sx={styles.root}>
            <BuildCardSkeleton />
          </Box>
        )
      : <>{children}</>;
}

function getStyles(theme) {
  return {
    root: {
      display: 'block',
      my: 1,
      maxWidth: theme.spacing(60),
    },
  };
}
