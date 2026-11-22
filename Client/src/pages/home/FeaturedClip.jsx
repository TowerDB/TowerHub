import { Box, Skeleton, Typography } from '@mui/material';
import { ClipPlayer } from '../../components/clips/ClipPlayer';
import { UserLink } from '../../components/users/UserLink';
import { api } from '../../utilities/api/api';
import { useApi } from '../../utilities/hooks/useApi';
import { useInView } from '../../utilities/hooks/useInView';
import { useTheme } from '../../utilities/hooks/useTheme';
import { entrance } from '../../utilities/theme/motion';

// Last week's Clip of the Week winner. Until there is one, the player stays empty. The player waits
// until it's on screen, so it doesn't play out of sight.
export function FeaturedClip() {
  const theme = useTheme();
  const styles = getStyles(theme);
  const [viewRef, isInView] = useInView();
  const { data: clip, isLoading } = useApi(api.clips.featured);

  return (
    <Box component="section" ref={viewRef} aria-labelledby="featured-clip-heading" sx={styles.root}>
      <Typography variant="h2" id="featured-clip-heading" sx={styles.heading}>Featured clip</Typography>
      <ClipTitle clip={clip} isLoading={isLoading} />
      <Box sx={styles.card}>
        {
          isLoading
            ? <Skeleton role="progressbar" aria-label="Loading featured clip" variant="rectangular" sx={styles.player} />
            : <ClipPlayer clip={isInView ? clip : null} isAutoplay sx={styles.player} />
        }
      </Box>
    </Box>
  );
}

// The clip's title, and who submitted it. Nothing once loaded without a winner.
function ClipTitle({ clip, isLoading }) {
  const theme = useTheme();
  const styles = getStyles(theme);

  return (
    isLoading
      ? (
          <Typography variant="overline" component="p" sx={styles.submitter}>
            <Skeleton sx={styles.submitterSkeleton} />
          </Typography>
        )
      : clip
        ? (
            <Typography variant="overline" component="p" sx={styles.submitter}>
              {`"${clip.title}"`} - Submitted by
              {' '}
              <UserLink
                id={clip.submitterId}
                name={clip.submitter}
                badge={clip.submitterBadge}
              />
            </Typography>
          )
        : null
  );
}

function getStyles(theme) {
  const { radius, colors } = theme.tokens;

  return {
    root: {
      display: 'flex',
      flexDirection: 'column',
      gap: { xs: 0.75, sm: 0.5 },
      ...entrance(theme, 0),
    },
    // Spaced like a Feed's header, so the card lines up with the feed beside it.
    heading: {
      position: 'relative',
      top: theme.spacing(-0.5),
      mb: -0.25,
    },
    // Fills what the news column beside it leaves, so the two end together.
    card: {
      display: 'flex',
      flexDirection: 'column',
      flex: 1,
      overflow: 'hidden',
      bgcolor: theme.palette.background.paper,
      border: `1px solid ${colors.borderStrong}`,
      borderRadius: radius.lg,
    },
    // 16 / 9 at least, and taller where the card has room.
    player: {
      flex: 1,
      width: '100%',
      height: 'auto',
      aspectRatio: '16 / 9',
    },
    // The name is teal like a link.
    submitter: {
      'mt': 0.25,
      'mb': 0.25,
      'mx': 0,
      'color': theme.palette.text.secondary,
      '& a': {
        color: theme.palette.primary.main,
      },
    },
    submitterSkeleton: {
      width: '40%',
    },
  };
}
