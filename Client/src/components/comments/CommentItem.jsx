import ReplyIcon from '@mui/icons-material/ReplyOutlined';
import { Avatar, Box, Button, ButtonBase, Collapse, Link, Stack, Typography } from '@mui/material';
import { useState } from 'react';
import { Link as RouterLink } from 'react-router';
import { formatNumericDate, toIsoDate } from '../../utilities/content/date';
import { canReport } from '../../utilities/content/permissions';
import { useCurrentUser } from '../../utilities/hooks/useCurrentUser';
import { useTheme } from '../../utilities/hooks/useTheme';
import { fade, highlight } from '../../utilities/theme/motion';
import { ReportButton } from '../buttons/ReportButton';
import { ConfirmDialog } from '../dialogs/ConfirmDialog';
import { CommentForm } from './CommentForm';

export function CommentItem({
  comment,
  reportTarget,
  canReply,
  isHighlighted = false,
  onReply,
  onEdit,
  onDelete,
  onFocusReplyTo,
  onHighlightEnd,
  sx,
}) {
  const theme = useTheme();
  const styles = getStyles(theme);
  const { user } = useCurrentUser();
  const [mode, setMode] = useState('view');
  // What the API allowed when it was asked, which a sign-out since has withdrawn.
  const canEdit = Boolean(comment.canEdit && user);
  const canDelete = Boolean(comment.canDelete && user);
  // Whoever can delete it has no need to report it.
  const canReportComment = !canDelete && canReport(user, comment.authorId);

  async function reply(body) {
    await onReply(body);
    setMode('view');
  }

  async function edit(body) {
    await onEdit(body);
    setMode('view');
  }

  return (
    <Box
      component="article"
      id={`comment-${comment.id}`}
      sx={[styles.root, isHighlighted && styles.highlight, sx]}
      onAnimationEnd={(event) => {
        // The text and forms animate inside too, and their ends bubble up.
        if (isHighlighted && event.pseudoElement === '::before') {
          onHighlightEnd();
        }
      }}
    >
      <Avatar
        src={comment.avatarUrl}
        alt=""
        slotProps={{ img: { referrerPolicy: 'no-referrer' } }}
        sx={styles.avatar}
      />
      <Stack sx={styles.content}>
        <Typography variant="overline" component="p" sx={styles.meta}>
          <Link component={RouterLink} to={`/users/${comment.authorId}`} color="inherit">
            {comment.author}
          </Link>
          <Box component="span" aria-hidden="true" sx={styles.divider}>|</Box>
          <Box component="span" sx={styles.date}>
            <time dateTime={toIsoDate(comment.publishedAt)}>
              {formatNumericDate(comment.publishedAt)}
            </time>
          </Box>
          {
            comment.replyToAuthorId && <CommentReply comment={comment} onFocus={onFocusReplyTo} />
          }
        </Typography>
        <CommentBody
          comment={comment}
          isEditing={mode === 'editing'}
          onEdit={edit}
          onCancel={() => setMode('view')}
        />
        {
          mode === 'view' && (
            <CommentControls
              comment={comment}
              reportTarget={reportTarget}
              canReply={canReply}
              canEdit={canEdit}
              canDelete={canDelete}
              canReport={canReportComment}
              onReply={() => setMode('replying')}
              onEdit={() => setMode('editing')}
              onDelete={onDelete}
            />
          )
        }
        <Collapse in={mode === 'replying'} mountOnEnter unmountOnExit>
          <CommentForm
            label={`Reply to ${comment.author}`}
            submitLabel="Reply"
            onSubmit={reply}
            onCancel={() => setMode('view')}
            sx={styles.reply}
          />
        </Collapse>
      </Stack>
    </Box>
  );
}

// Who the comment answers, as a button that scrolls to their comment.
function CommentReply({ comment, onFocus }) {
  const theme = useTheme();
  const styles = getReplyStyles(theme);

  return (
    <ButtonBase
      component="span"
      aria-label={`Go to ${comment.replyToAuthor}'s comment`}
      onClick={() => onFocus(comment.replyToId)}
      sx={styles.root}
    >
      <ReplyIcon fontSize="small" sx={styles.icon} />
      <Avatar
        component="span"
        src={comment.replyToAvatarUrl}
        alt=""
        slotProps={{ img: { referrerPolicy: 'no-referrer' } }}
        sx={styles.avatar}
      />
    </ButtonBase>
  );
}

function CommentBody({ comment, isEditing, onEdit, onCancel }) {
  const theme = useTheme();
  const styles = getBodyStyles(theme);

  return (
    isEditing
      ? (
          <Box sx={styles.editor}>
            <CommentForm
              label="Edit your comment"
              submitLabel="Save"
              initialBody={comment.body}
              onSubmit={onEdit}
              onCancel={onCancel}
            />
          </Box>
        )
      : (
          <Typography key={comment.body} sx={styles.text}>
            {comment.body}
            {comment.updatedAt && <Box component="span" sx={styles.edited}> (edited)</Box>}
          </Typography>
        )
  );
}

function getBodyStyles(theme) {
  return {
    editor: fade(theme),
    // Plain text, so the commenter's line breaks are the only formatting it has.
    // Fades in again when an edit changes it.
    text: {
      whiteSpace: 'pre-line',
      overflowWrap: 'anywhere',
      lineHeight: 1.6,
      ...fade(theme),
    },
    edited: {
      color: theme.palette.text.muted,
      typography: 'caption',
    },
  };
}

function CommentControls({
  comment,
  reportTarget,
  canReply,
  canEdit,
  canDelete,
  canReport,
  onReply,
  onEdit,
  onDelete,
}) {
  const theme = useTheme();
  const styles = getControlsStyles(theme);

  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  async function confirmDelete() {
    setIsDeleting(true);
    try {
      await onDelete();
    }
    catch {
      // The failure is already shown, and the comment stays.
    }

    setIsDeleting(false);
    setIsConfirmingDelete(false);
  }

  return (
    <Box sx={styles.root}>
      {canReply && <Button size="small" onClick={onReply} sx={styles.button}>Reply</Button>}
      {canEdit && <Button size="small" onClick={onEdit} sx={styles.button}>Edit</Button>}
      {canDelete && <Button size="small" color="error" onClick={() => setIsConfirmingDelete(true)} sx={styles.button}>Delete</Button>}
      {canReport && <ReportButton target={reportTarget} id={comment.id} noun="comment" isCompact sx={styles.report} />}
      <ConfirmDialog
        open={isConfirmingDelete}
        title="Delete comment"
        message="Delete this comment? This can't be undone."
        isLoading={isDeleting}
        onConfirm={confirmDelete}
        onCancel={() => setIsConfirmingDelete(false)}
      />
    </Box>
  );
}

function getControlsStyles(theme) {
  return {
    // Fades back in when a form closes.
    root: {
      display: 'flex',
      flexWrap: 'wrap',
      mt: 0.5,
      ...fade(theme),
    },
    button: {
      'minHeight': theme.spacing(theme.tokens.layout.buttonHeight - 1),
      'minWidth': theme.spacing(theme.tokens.layout.buttonHeight - 1),
      'px': 1,
      '&:hover': {
        bgcolor: 'transparent',
        textDecoration: 'underline',
      },
    },
    // Square, as tall as the text buttons beside it.
    report: {
      width: theme.spacing(theme.tokens.layout.buttonHeight - 1),
      height: theme.spacing(theme.tokens.layout.buttonHeight - 1),
    },
  };
}

function getReplyStyles(theme) {
  return {
    // Sits in the first line of the text, which wraps around it.
    root: {
      'display': 'inline-flex',
      'alignItems': 'center',
      'gap': 0.5,
      'ml': 1,
      'px': 0.5,
      'py': 0.25,
      'verticalAlign': 'middle',
      'borderRadius': theme.tokens.radius.sm,
      '&:hover': {
        bgcolor: theme.palette.action.hover,
      },
    },
    icon: {
      fontSize: theme.spacing(2),
      color: theme.palette.text.muted,
    },
    avatar: {
      width: theme.spacing(2),
      height: theme.spacing(2),
    },
  };
}

function getStyles(theme) {
  return {
    root: {
      display: 'flex',
      gap: 1.5,
      // Room for the highlight to spread past the text, taken back from the margin.
      p: 1,
      m: -1,
      borderRadius: theme.tokens.radius.sm,
    },
    // A glow laid over the comment, so the comment's own entrance animation is left alone.
    highlight: {
      'position': 'relative',
      '&::before': {
        content: '""',
        position: 'absolute',
        inset: 0,
        borderRadius: 'inherit',
        pointerEvents: 'none',
        ...highlight(theme),
      },
    },
    reply: {
      mt: 0.5,
    },
    avatar: {
      width: theme.spacing(4),
      height: theme.spacing(4),
      border: `1px solid ${theme.tokens.colors.borderStrong}`,
    },
    content: {
      flex: 1,
      minWidth: 0,
      gap: 0.5,
    },
    meta: {
      display: 'flex',
      alignItems: 'center',
      color: theme.palette.text.secondary,
    },
    divider: {
      mx: 0.5,
      color: theme.palette.text.muted,
    },
    date: {
      fontSize: '0.85em',
    },
  };
}
