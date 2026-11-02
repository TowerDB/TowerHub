import { Box, Skeleton } from '@mui/material';
import { useAppContext } from '../../utilities/hooks/useAppContext';
import { useTheme } from '../../utilities/hooks/useTheme';
import { EternalAbilityCard } from '../cards/EternalAbilityCard';

// An @ability:slug in a guide, where the slug is the eternal's: its core ability's card. A slug
// that isn't an eternal with an ability shows as the text typed.
export function MarkdownAbility({ slug, children }) {
  const theme = useTheme();
  const styles = getStyles(theme);
  const { eternals, isLoading } = useAppContext();
  const ability = eternals?.find((candidate) => candidate.slug === slug)?.ability;

  return ability
    ? (
        <Box component="span" sx={styles.root}>
          <EternalAbilityCard ability={ability} eternalSlug={slug} />
        </Box>
      )
    : isLoading
      ? <Skeleton variant="rounded" component="span" role="progressbar" aria-label="Loading ability" sx={styles.skeleton} />
      : <>{children}</>;
}

function getStyles(theme) {
  return {
    root: {
      display: 'block',
      my: 1,
      maxWidth: theme.spacing(60),
    },
    skeleton: {
      display: 'block',
      my: 1,
      maxWidth: theme.spacing(60),
      height: theme.spacing(15),
    },
  };
}
