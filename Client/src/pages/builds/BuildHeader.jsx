import { Box, Chip, Typography } from '@mui/material';
import { RatingAverage } from '../../components/ratings/RatingAverage';
import { ShareButton } from '../../components/buttons/ShareButton';
import { UserLink } from '../../components/users/UserLink';
import { formatDate, toIsoDate } from '../../utilities/content/date';
import { getTagLabel } from '../../utilities/game/builds';
import { useTheme } from '../../utilities/hooks/useTheme';
import { entrance } from '../../utilities/theme/motion';

// `rating` is what useRating returns.
export function BuildHeader({ build, rating }) {
  const theme = useTheme();
  const styles = getStyles();

  return (
    <Box sx={styles.root}>
      <BuildDates build={build} sx={entrance(theme, 0)} />
      <Box sx={[styles.titleRow, entrance(theme, 2)]}>
        <Typography variant="h1" id="build-name" sx={styles.title}>{build.name}</Typography>
        <ShareButton title={build.name} url={`${window.location.origin}/builds/${build.slug}`} label="Share build" />
      </Box>
      <Typography variant="overline" component="p" sx={entrance(theme, 3)}>
        Created by:{' '}
        <UserLink id={build.authorId} name={build.author} badge={build.authorBadge} />
      </Typography>
      <Box sx={[styles.tagRow, entrance(theme, 4)]}>
        {
          build.tags.length > 0 && (
            <Box sx={styles.chips}>
              {build.tags.map((tag) => <Chip key={tag} variant="label" label={getTagLabel(tag)} size="small" />)}
            </Box>
          )
        }
        <RatingAverage rating={rating} target="builds" targetId={build.id} noun="build" />
      </Box>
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
    // The rating wraps below the tags when they leave it no room.
    tagRow: {
      display: 'flex',
      flexWrap: 'wrap',
      alignItems: 'center',
      gap: 1,
      mt: 1,
    },
    chips: {
      display: 'flex',
      flexWrap: 'wrap',
      alignItems: 'center',
      gap: 1,
    },
  };
}
