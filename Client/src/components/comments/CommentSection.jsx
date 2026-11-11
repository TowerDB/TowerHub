import { Box, Button, Link, Pagination, Skeleton, Stack, Typography } from '@mui/material';
import { useRef, useState } from 'react';
import { Link as RouterLink, useLocation } from 'react-router';
import { api } from '../../utilities/api/api';
import {
  addComment,
  addReplies,
  commentPageSize,
  readPage,
  removeComment,
  replaceComment,
} from '../../utilities/content/comments';
import { canPublish } from '../../utilities/content/permissions';
import { commentReportTargets } from '../../utilities/content/reports';
import { useApi } from '../../utilities/hooks/useApi';
import { useCurrentUser } from '../../utilities/hooks/useCurrentUser';
import { useTheme } from '../../utilities/hooks/useTheme';
import { entrance } from '../../utilities/theme/motion';
import { CommentForm } from './CommentForm';
import { CommentItem } from './CommentItem';

// The comments on an article, guide or build, with a box to add one. `target` is news, guides or
// builds, and `targetId` the Id of the article, guide or build. Top-level comments come a page at a
// time, and each thread shows its first replies with a button for more.
export function CommentSection({ target, targetId }) {
  const theme = useTheme();
  const styles = getStyles(theme);
  const rootRef = useRef(null);
  const { user, isLoading: isUserLoading } = useCurrentUser();
  const [highlightedId, setHighlightedId] = useState(null);
  const [pageState, setPageState] = useState({ resetKey: `${target}/${targetId}`, number: 1 });
  // A different target starts on its first page, set during render so the old page is never drawn.
  if (pageState.resetKey !== `${target}/${targetId}`) {
    setPageState({ resetKey: `${target}/${targetId}`, number: 1 });
  }

  const pageNumber = pageState.number;
  const { data: page, isLoading, setData: setPage } = useApi(
    async (signal) => readPage(await api.comments.list(target, targetId, pageNumber, signal)),
    `${target}/${targetId}/${pageNumber}`,
  );
  const canComment = canPublish(user);
  const pageCount = page ? Math.ceil(page.total / commentPageSize) : 0;

  function goToPage(number) {
    setPageState({ resetKey: pageState.resetKey, number });
  }

  function handlePageChange(event, number) {
    goToPage(number);
    if (rootRef.current.getBoundingClientRect().top < 0) {
      rootRef.current.scrollIntoView({ block: 'start' });
    }
  }

  // The comment a reply answers is on the page already, as it comes before the reply.
  function focusComment(id) {
    const element = document.getElementById(`comment-${id}`);
    if (element) {
      element.scrollIntoView({ block: 'center', behavior: 'smooth' });
      setHighlightedId(id);
    }
  }

  async function add(body, parentId) {
    const created = await api.comments.create(target, targetId, { body, parentId });
    // A new top-level comment is the newest, so it belongs on the first page.
    if (parentId === null && pageNumber !== 1) {
      goToPage(1);
    }
    else {
      setPage(addComment(page, created));
    }
  }

  async function edit(id, body) {
    const updated = await api.comments.update(target, targetId, id, body);
    setPage(replaceComment(page, updated));
  }

  async function remove(id) {
    const { removed } = await api.comments.remove(target, targetId, id);
    const next = removeComment(page, id, removed);
    if (next.items.length === 0 && pageNumber > 1) {
      goToPage(pageNumber - 1);
    }
    else {
      setPage(next);
    }
  }

  async function loadMore(thread) {
    const more = await api.comments.replies(target, targetId, thread.comment.id, thread.loaded);
    setPage(addReplies(page, thread.comment.id, more));
  }

  return (
    <Box ref={rootRef} component="section" aria-labelledby="comments-heading" sx={styles.root}>
      <Box sx={styles.header}>
        <Typography variant="h2" id="comments-heading">
          {page ? `Comments (${page.count})` : 'Comments'}
        </Typography>
      </Box>
      {
        isUserLoading
          ? null
          : canComment
            ? (
                <CommentForm
                  label="Add a comment"
                  submitLabel="Post"
                  onSubmit={(body) => add(body, null)}
                  sx={styles.compose}
                />
              )
            : <CommentGate user={user} />
      }
      {
        isLoading
          ? <CommentsSkeleton />
          : page
            ? page.items.length > 0
              ? (
                  <Stack sx={styles.threads}>
                    {
                      page.items.map((thread, index) => (
                        <CommentThread
                          key={thread.comment.id}
                          thread={thread}
                          reportTarget={commentReportTargets[target]}
                          order={index}
                          canReply={canComment}
                          highlightedId={highlightedId}
                          onFocusReplyTo={focusComment}
                          onHighlightEnd={() => setHighlightedId(null)}
                          onReply={add}
                          onEdit={edit}
                          onDelete={remove}
                          onLoadMore={loadMore}
                        />
                      ))
                    }
                  </Stack>
                )
              : <Typography sx={styles.empty}>No comments yet.</Typography>
            : null
      }
      {
        pageCount > 1 && (
          <Pagination
            count={pageCount}
            page={pageNumber}
            shape="rounded"
            onChange={handlePageChange}
            sx={styles.pagination}
          />
        )
      }
    </Box>
  );
}

// A top-level comment with its replies indented under it. Replying to a reply is saved under the
// top-level comment, so every reply here answers with the thread's own Id as the parent.
function CommentThread({
  thread,
  reportTarget,
  order,
  canReply,
  highlightedId,
  onFocusReplyTo,
  onHighlightEnd,
  onReply,
  onEdit,
  onDelete,
  onLoadMore,
}) {
  const theme = useTheme();
  const styles = getStyles(theme, order);
  const [isLoadingMore, setIsLoadingMore] = useState(false);

  async function loadMore() {
    setIsLoadingMore(true);
    try {
      await onLoadMore(thread);
    }
    catch {
      // The failure is already shown, and the button stays for another try.
    }

    setIsLoadingMore(false);
  }

  return (
    <Stack sx={styles.thread}>
      <CommentItem
        comment={thread.comment}
        reportTarget={reportTarget}
        canReply={canReply}
        isHighlighted={highlightedId === thread.comment.id}
        onFocusReplyTo={onFocusReplyTo}
        onHighlightEnd={onHighlightEnd}
        onReply={(body) => onReply(body, thread.comment.id)}
        onEdit={(body) => onEdit(thread.comment.id, body)}
        onDelete={() => onDelete(thread.comment.id)}
      />
      {
        thread.replies.length > 0 && (
          <Stack sx={styles.replies}>
            {
              thread.replies.map((reply) => (
                <CommentItem
                  key={reply.id}
                  comment={reply}
                  reportTarget={reportTarget}
                  sx={styles.replyItem}
                  canReply={canReply}
                  isHighlighted={highlightedId === reply.id}
                  onFocusReplyTo={onFocusReplyTo}
                  onHighlightEnd={onHighlightEnd}
                  onReply={(body) => onReply(body, thread.comment.id)}
                  onEdit={(body) => onEdit(reply.id, body)}
                  onDelete={() => onDelete(reply.id)}
                />
              ))
            }
          </Stack>
        )
      }
      {
        thread.replyCount > thread.replies.length && (
          <Button variant="outlined" disabled={isLoadingMore} onClick={loadMore} sx={styles.seeMore}>
            See more
          </Button>
        )
      }
    </Stack>
  );
}

// Says why the reader has no box to comment in. Sign-in is a plain link that returns to this page.
function CommentGate({ user }) {
  const theme = useTheme();
  const styles = getStyles(theme);
  const location = useLocation();
  const returnUrl = encodeURIComponent(location.pathname + location.search);

  return (
    <Typography sx={styles.empty}>
      {
        !user
          ? <><Link href={`/api/auth/discord/login?returnUrl=${returnUrl}`}>Sign in</Link> to join the discussion.</>
          : user.isBanned
            ? 'You can\'t comment while you\'re banned.'
            : <><Link component={RouterLink} to="/profile">Choose a username</Link> to join the discussion.</>
      }
    </Typography>
  );
}

function CommentsSkeleton() {
  const theme = useTheme();
  const styles = getStyles(theme);

  return (
    <Stack role="progressbar" aria-label="Loading comments" sx={styles.threads}>
      {
        Array.from({ length: 3 }, (_, index) => (
          <Box key={index} sx={styles.skeletonRow}>
            <Skeleton variant="circular" sx={styles.skeletonAvatar} />
            <Box sx={styles.skeletonText}>
              <Skeleton variant="text" sx={styles.skeletonMeta} />
              <Skeleton variant="text" />
            </Box>
          </Box>
        ))
      }
    </Stack>
  );
}

function getStyles(theme, order = 0) {
  return {
    // Set apart from the article above it by a rule across the full width and room around it,
    // while what's under the rule keeps to a readable width.
    root: {
      'display': 'flex',
      'flexDirection': 'column',
      'gap': 2,
      '& > *': {
        maxWidth: theme.tokens.layout.readingWidth,
      },
      'mt': { xs: 3, md: 5 },
      'pt': { xs: 4, md: 5 },
      'borderTop': `1px solid ${theme.palette.divider}`,
    },
    compose: entrance(theme, 1),
    header: {
      display: 'flex',
      flexWrap: 'wrap',
      alignItems: 'center',
      justifyContent: 'space-between',
      columnGap: 3,
      ...entrance(theme, 0),
    },
    threads: {
      gap: 1.5,
    },
    // A card per thread, so it's clear where one ends and the next begins. Cards rise in one
    // after another, and a newly posted one rises on its own.
    thread: {
      gap: 2,
      p: 2,
      bgcolor: theme.tokens.colors.panel,
      border: `1px solid ${theme.tokens.colors.border}`,
      borderRadius: theme.tokens.radius.lg,
      ...entrance(theme, order),
    },
    replyItem: entrance(theme),
    // Indented under the comment they reply to, past its avatar.
    replies: {
      gap: 2,
      ml: { xs: 0.5, sm: 2 },
      pl: 1.5,
      borderLeft: `1px solid ${theme.palette.divider}`,
    },
    // Left-aligned and only as wide as its label, like the changelog's.
    seeMore: {
      alignSelf: 'flex-start',
      // The same inset as the replies, so it lines up with their left border.
      ml: { xs: 0.5, sm: 2 },
      minHeight: theme.spacing(theme.tokens.layout.buttonHeight),
    },
    pagination: {
      alignSelf: 'center',
    },
    empty: {
      color: theme.palette.text.secondary,
      ...entrance(theme, 1),
    },
    skeletonRow: {
      display: 'flex',
      gap: 1.5,
    },
    skeletonAvatar: {
      width: theme.spacing(4),
      height: theme.spacing(4),
      flexShrink: 0,
    },
    skeletonText: {
      flex: 1,
    },
    skeletonMeta: {
      typography: 'overline',
      width: '30%',
    },
  };
}
