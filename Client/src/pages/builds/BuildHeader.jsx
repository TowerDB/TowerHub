import { Box, Chip, Link, Typography } from '@mui/material';
import { Link as RouterLink } from 'react-router';
import { BuildWarnings } from '../../components/builds/BuildWarnings';
import { RatingAverage } from '../../components/ratings/RatingAverage';
import { ShareButton } from '../../components/buttons/ShareButton';
import { formatDate, toIsoDate } from '../../utilities/content/date';
import { useTheme } from '../../utilities/hooks/useTheme';
import { entrance } from '../../utilities/theme/motion';

// `rating` is what useRating returns.
export function BuildHeader({ build, rating }) {
  const theme = useTheme();
  const styles = getStyles();
  const hasStatus = build.changes.length > 0
    || build.unavailableItems.length > 0
    || build.outOfRotationItems.length > 0;

  return (
    <Box sx={styles.root}>
      <BuildDates build={build} sx={entrance(theme, 0)} />
      {
        hasStatus && (
          <Box sx={[styles.chips, entrance(theme, 1)]}>
            <BuildWarnings build={build} />
          </Box>
        )
      }
      <Box sx={[styles.titleRow, entrance(theme, 2)]}>
        <Typography variant="h1" id="build-name" sx={styles.title}>{build.name}</Typography>
        <ShareButton title={build.name} url={`${window.location.origin}/builds/${build.id}`} label="Share build" />
      </Box>
      <Typography variant="overline" component="p" sx={entrance(theme, 3)}>
        Created by:{' '}
        <Link component={RouterLink} to={`/users/${build.authorId}`} color="inherit">{build.author}</Link>
      </Typography>
      {
        build.tags.length > 0 && (
          <Box sx={[styles.chips, styles.tags, entrance(theme, 4)]}>
            {build.tags.map((tag) => <Chip key={tag} variant="label" label={tag} size="small" />)}
          </Box>
        )
      }
      <RatingAverage rating={rating} target="builds" targetId={build.id} noun="build" />
    </Box>
  );
}

function BuildDates({ build, sx }) {
  return (
    <Typography variant="overline" component="p" sx={sx}>
      <time dateTime={toIsoDate(build.publishedAt)}>{formatDate(build.publishedAt)}</time>
      {
        build.updatedAt && (
          <>
            <Box component="span" aria-hidden="true"> - </Box>
            Updated{' '}
            <time dateTime={toIsoDate(build.updatedAt)}>{formatDate(build.updatedAt)}</time>
          </>
        )
      }
    </Typography>
  );
}

function getStyles() {
  return {
    root: {
      display: 'flex',
      flexDirection: 'column',
      gap: 0.5,
    },
    // The share button sits at the top right, beside the name's first line however far it wraps.
    titleRow: {
      display: 'flex',
      alignItems: 'flex-start',
      justifyContent: 'space-between',
      gap: 1,
      mt: 0.5,
    },
    title: {
      overflowWrap: 'anywhere',
    },
    chips: {
      display: 'flex',
      flexWrap: 'wrap',
      alignItems: 'center',
      gap: 1,
      mt: 0.5,
    },
    tags: {
      mt: 1,
    },
  };
}
