import { Box, Link, Skeleton, Typography } from '@mui/material';
import { UserLink } from '../../components/users/UserLink';
import { api } from '../../utilities/api/api';
import { getClipUrl } from '../../utilities/content/clips';
import { useApi } from '../../utilities/hooks/useApi';
import { useTheme } from '../../utilities/hooks/useTheme';
import { entrance } from '../../utilities/theme/motion';

// The top 10 of last week's round, most liked first. Its likes are final, and each clip links to
// its own site to watch again.
export function ClipStandings() {
  const theme = useTheme();
  const styles = getStyles(theme);
  const { data: standings, error, isLoading } = useApi(api.clips.previousStandings);

  // A failed request has already shown its toast. The vote doesn't depend on this, so it leaves
  // the section out rather than claiming no clips were submitted.
  return (
    error
      ? null
      : (
          <Box component="section" aria-labelledby="standings-heading" sx={styles.root}>
            <Typography variant="h2" id="standings-heading">Last week's top 10</Typography>
            {
              isLoading
                ? (
                    <Box role="progressbar" aria-label="Loading standings" sx={styles.list}>
                      {Array.from({ length: 10 }, (_, index) => <Skeleton key={index} variant="rounded" sx={styles.rowSkeleton} />)}
                    </Box>
                  )
                : standings.length > 0
                  ? (
                      <Box component="ol" sx={styles.list}>
                        {
                          standings.map((standing, index) => (
                            <ClipStandingResult
                              key={standing.id}
                              standing={standing}
                              rank={index + 1}
                            />
                          ))
                        }
                      </Box>
                    )
                  : <Typography sx={styles.empty}>No clips were submitted last week.</Typography>
            }
          </Box>
        )
  );
}

// First place is highlighted.
function ClipStandingResult({ standing, rank }) {
  const theme = useTheme();
  const styles = getStyles(theme);

  return (
    <Box component="li" sx={styles.row}>
      <Typography variant="h5" component="span" sx={[styles.rank, rank === 1 && styles.leader]}>
        {rank}
      </Typography>
      <Box sx={styles.text}>
        <Link href={getClipUrl(standing)} target="_blank" rel="noopener noreferrer" sx={styles.title}>
          {standing.title}
        </Link>
        <Typography variant="caption" component="p" sx={styles.submitter}>
          by
          {' '}
          <UserLink
            id={standing.submitterId}
            name={standing.submitter}
            badge={standing.submitterBadge}
          />
        </Typography>
      </Box>
      <Typography variant="body2" sx={styles.likes}>
        {standing.likes} {standing.likes === 1 ? 'like' : 'likes'}
      </Typography>
    </Box>
  );
}

function getStyles(theme) {
  return {
    root: {
      display: 'flex',
      flexDirection: 'column',
      gap: 1.5,
      ...entrance(theme, 1),
    },
    list: {
      display: 'flex',
      flexDirection: 'column',
      gap: 1,
      m: 0,
      p: 0,
      listStyle: 'none',
    },
    rowSkeleton: {
      height: theme.spacing(8),
    },
    empty: {
      color: theme.palette.text.secondary,
    },
    row: {
      display: 'flex',
      alignItems: 'center',
      gap: 1.5,
      px: 1.5,
      py: 1,
      bgcolor: theme.palette.background.paper,
      border: `1px solid ${theme.palette.divider}`,
      borderRadius: 1,
    },
    rank: {
      minWidth: theme.spacing(3),
      textAlign: 'center',
      color: theme.palette.text.muted,
    },
    leader: {
      color: theme.palette.secondary.main,
    },
    text: {
      flex: 1,
      minWidth: 0,
    },
    title: {
      display: 'block',
      overflowWrap: 'anywhere',
    },
    submitter: {
      color: theme.palette.text.secondary,
    },
    likes: {
      flexShrink: 0,
      color: theme.palette.text.secondary,
    },
  };
}
