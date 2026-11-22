import DeleteIcon from '@mui/icons-material/DeleteOutlined';
import ThumbDownIcon from '@mui/icons-material/ThumbDownOutlined';
import ThumbUpIcon from '@mui/icons-material/ThumbUpOutlined';
import { Box, Button, Link, Skeleton, Typography } from '@mui/material';
import { useState } from 'react';
import { ReportButton } from '../../components/buttons/ReportButton';
import { ClipPlayer } from '../../components/clips/ClipPlayer';
import { ConfirmDialog } from '../../components/dialogs/ConfirmDialog';
import { UserLink } from '../../components/users/UserLink';
import { api } from '../../utilities/api/api';
import { formatDateTime } from '../../utilities/content/date';
import { canReport, isAdmin } from '../../utilities/content/permissions';
import { useApi } from '../../utilities/hooks/useApi';
import { useCurrentUser } from '../../utilities/hooks/useCurrentUser';
import { useTheme } from '../../utilities/hooks/useTheme';
import { entrance } from '../../utilities/theme/motion';

// When this week's vote closes, and the next clip in the user's queue to like or dislike. A rating
// is final, and the next clip takes its place. An admin deletes a clip rather than reporting it.
export function ClipVote() {
  const theme = useTheme();
  const styles = getStyles(theme);
  const { isLoading: isUserLoading } = useCurrentUser();
  const { data: currentRound, isLoading: isRoundLoading, setData } = useApi(api.clips.queue);
  const isLoading = isUserLoading || isRoundLoading || !currentRound;
  const endsAt = currentRound?.endsAt;

  // A clip leaves the queue once rated, reported or deleted, without reading the round again,
  // which would shuffle it.
  function dequeue(clip) {
    setData({
      ...currentRound,
      queue: currentRound.queue.filter((queued) => queued.id !== clip.id),
    });
  }

  return (
    <Box component="section" aria-label="Vote" sx={styles.root}>
      <Typography sx={styles.closes}>
        {
          endsAt
            ? <>Voting closes <time dateTime={endsAt}>{formatDateTime(endsAt)}</time></>
            : <Skeleton sx={styles.closesSkeleton} />
        }
      </Typography>
      <ClipVoteCard
        clip={currentRound?.queue[0]}
        endsAt={endsAt}
        isLoading={isLoading}
        onDequeue={dequeue}
      />
    </Box>
  );
}

// The next clip to vote on, or when the next round opens once there's nothing left to rate.
function ClipVoteCard({ clip, endsAt, isLoading, onDequeue }) {
  const theme = useTheme();
  const styles = getStyles(theme);

  return (
    <Box sx={styles.card}>
      {
        isLoading
          ? (
              <Box role="progressbar" aria-label="Loading clips">
                <Skeleton variant="rounded" sx={styles.player} />
                <Skeleton variant="rounded" sx={styles.detailsSkeleton} />
              </Box>
            )
          : clip
            ? (
                <>
                  <ClipPlayer clip={clip} />
                  <ClipFooter clip={clip} onDequeue={onDequeue} />
                </>
              )
            : (
                <Box sx={styles.empty}>
                  <Typography sx={styles.notice}>
                    {`You're all caught up. The next round opens ${formatDateTime(endsAt)}.`}
                  </Typography>
                </Box>
              )
      }
    </Box>
  );
}

// Under the player: the clip's title and submitter, and what the user can do about it. Like or
// dislike for someone who can vote, and Delete for an admin or Report for anyone else who can.
function ClipFooter({ clip, onDequeue }) {
  const theme = useTheme();
  const styles = getStyles(theme);
  const { user } = useCurrentUser();
  const [isRating, setIsRating] = useState(false);
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  // Kept apart from `clip`, so the dialog still names it while it fades out over the next one.
  const [deleting, setDeleting] = useState(null);
  const returnUrl = encodeURIComponent(window.location.pathname + window.location.search);

  async function rate(isLiked) {
    setIsRating(true);
    try {
      await api.clips.rate(clip.id, isLiked);
      onDequeue(clip);
    }
    catch (error) {
      // Rated already, as from another tab, so it's done either way.
      if (error.status === 409) {
        onDequeue(clip);
      }
    }

    setIsRating(false);
  }

  function startDeleting() {
    setDeleting(clip);
    setIsConfirmingDelete(true);
  }

  async function confirmDelete() {
    setIsDeleting(true);
    try {
      await api.clips.remove(deleting.id);
      onDequeue(deleting);
    }
    catch {
      // The failure is already shown, and the clip stays.
    }

    setIsDeleting(false);
    setIsConfirmingDelete(false);
  }

  return (
    <>
      <Box sx={styles.details}>
        <Box sx={styles.text}>
          <Typography variant="h4" component="h3" sx={styles.title}>{clip.title}</Typography>
          <Typography variant="overline" component="p" sx={styles.submitter}>
            Submitted by
            {' '}
            <UserLink
              id={clip.submitterId}
              name={clip.submitter}
              badge={clip.submitterBadge}
            />
          </Typography>
        </Box>
        <Box sx={styles.actions}>
          {
            !user
              ? (
                  <Typography sx={styles.notice}>
                    <Link href={`/api/auth/discord/login?returnUrl=${returnUrl}`}>Sign in</Link> to vote.
                  </Typography>
                )
              : (
                  <>
                    <Button
                      variant="outlined"
                      startIcon={<ThumbUpIcon />}
                      disabled={isRating || user.isBanned}
                      onClick={() => rate(true)}
                    >
                      Like
                    </Button>
                    <Button
                      variant="outlined"
                      color="inherit"
                      startIcon={<ThumbDownIcon />}
                      disabled={isRating || user.isBanned}
                      onClick={() => rate(false)}
                      sx={styles.dislike}
                    >
                      Dislike
                    </Button>
                  </>
                )
          }
          {
            isAdmin(user)
              ? (
                  <Button color="error" startIcon={<DeleteIcon />} onClick={startDeleting}>
                    Delete
                  </Button>
                )
              : canReport(user, clip.submitterId)
                ? (
                    <ReportButton
                      key={clip.id}
                      target="Clips"
                      id={clip.id}
                      noun="clip"
                      isCompact
                      onReported={() => onDequeue(clip)}
                    />
                  )
                : null
          }
        </Box>
      </Box>
      <ConfirmDialog
        open={isConfirmingDelete}
        title="Delete clip"
        message={`Delete "${deleting?.title}"? Its votes go with it. This can't be undone.`}
        isLoading={isDeleting}
        onConfirm={confirmDelete}
        onCancel={() => setIsConfirmingDelete(false)}
      />
    </>
  );
}

function getStyles(theme) {
  const { radius, colors } = theme.tokens;

  return {
    root: {
      display: 'flex',
      flexDirection: 'column',
      gap: 1.5,
      ...entrance(theme, 0),
    },
    closes: {
      color: theme.palette.text.secondary,
      fontStyle: 'italic',
    },
    closesSkeleton: {
      width: '30%',
    },
    card: {
      overflow: 'hidden',
      bgcolor: theme.palette.background.paper,
      border: `1px solid ${colors.borderStrong}`,
      borderRadius: radius.lg,
    },
    player: {
      width: '100%',
      height: 'auto',
      aspectRatio: '16 / 9',
    },
    detailsSkeleton: {
      height: theme.spacing(10),
    },
    // The title over the buttons on phones, beside them from sm.
    details: {
      display: 'flex',
      flexDirection: { xs: 'column', sm: 'row' },
      alignItems: { xs: 'stretch', sm: 'center' },
      gap: 2,
      p: 2,
      borderTop: `1px solid ${theme.palette.divider}`,
    },
    text: {
      flex: 1,
      minWidth: 0,
    },
    title: {
      overflowWrap: 'anywhere',
    },
    // The name is teal like a link.
    submitter: {
      'color': theme.palette.text.secondary,
      '& a': {
        color: theme.palette.primary.main,
      },
    },
    actions: {
      display: 'flex',
      flexWrap: 'wrap',
      alignItems: 'center',
      gap: 1,
    },
    // Quieter than Like, as a dislike counts for nothing.
    dislike: {
      color: theme.palette.text.secondary,
      borderColor: theme.palette.divider,
    },
    notice: {
      color: theme.palette.text.secondary,
    },
    // Holds the player's place, so the card keeps its size once the queue runs out.
    empty: {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      aspectRatio: '16 / 9',
      p: 3,
      textAlign: 'center',
    },
  };
}
