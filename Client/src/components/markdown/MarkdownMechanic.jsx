import { Skeleton } from '@mui/material';
import { api } from '../../utilities/api/api';
import { useApi } from '../../utilities/hooks/useApi';
import { useTheme } from '../../utilities/hooks/useTheme';
import { MechanicChip } from '../chips/MechanicChip';

// An @mechanic:slug in a guide: the same chip as on an item, with the definition in a tooltip. A
// slug that isn't a glossary term shows as the text typed.
export function MarkdownMechanic({ slug, children }) {
  const theme = useTheme();
  const styles = getStyles(theme);
  const { data: mechanic, isLoading } = useApi((signal) => api.mechanics.get(slug, signal), slug);

  return mechanic
    ? <MechanicChip mechanic={mechanic} component="span" />
    : isLoading
      ? <Skeleton variant="text" component="span" role="progressbar" aria-label="Loading mechanic" sx={styles.skeleton} />
      : <>{children}</>;
}

function getStyles(theme) {
  return {
    skeleton: {
      display: 'inline-block',
      width: theme.spacing(8),
    },
  };
}
