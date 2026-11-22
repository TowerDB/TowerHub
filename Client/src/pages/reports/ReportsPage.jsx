import { Avatar, Box, Button, Link, Pagination, Stack, Typography } from '@mui/material';
import { useState } from 'react';
import { Link as RouterLink } from 'react-router';
import { ClipPlayer } from '../../components/clips/ClipPlayer';
import { ConfirmDialog } from '../../components/dialogs/ConfirmDialog';
import { StackSkeleton } from '../../components/skeletons/StackSkeleton';
import { UserLink } from '../../components/users/UserLink';
import { api } from '../../utilities/api/api';
import { formatDate, toIsoDate } from '../../utilities/content/date';
import { isAdmin } from '../../utilities/content/permissions';
import { reportKinds, reportPageSize } from '../../utilities/content/reports';
import { useCurrentUser } from '../../utilities/hooks/useCurrentUser';
import { usePagedResults } from '../../utilities/hooks/usePagedResults';
import { useTheme } from '../../utilities/hooks/useTheme';
import { entrance } from '../../utilities/theme/motion';
import { NotFoundPage } from '../errors/NotFoundPage';
import { SectionHubPage } from '../hubs/SectionHubPage';

const skeletonHeights = [16, 16, 16];

// The feed has no filters, so its values never change.
const noFilters = {};

// For admins: the guides, builds and comments users have reported, most reported first.
export function ReportsPage() {
  const { user, isLoading } = useCurrentUser();

  // Nothing until the user is known, so no one who'll get the not-found page sees a skeleton.
  return (
    isLoading
      ? null
      : isAdmin(user)
        ? <ReportFeed />
        : <NotFoundPage />
  );
}

function ReportFeed() {
  const theme = useTheme();
  const styles = getStyles(theme);
  const { results, total, isLoading, page, pageCount, setPage } = usePagedResults(
    { pageSize: reportPageSize, load: (query, signal) => api.reports.list(query.page, signal) },
    noFilters,
  );

  // Read again rather than dropped from the list, as deleting a guide or build takes its reported
  // comments with it, and the next page's first moves up. The last one on a page goes back a page.
  function reload() {
    setPage(results.length === 1 && page > 1 ? page - 1 : page);
  }

  async function dismiss(item) {
    await api.reports.dismiss(item.target, item.id);
    reload();
  }

  async function remove(item) {
    await reportKinds[item.target].remove(item);
    reload();
  }

  return (
    <SectionHubPage
      title="Reports"
      description="Most reported first. Dismissing clears the reports. nothing gets deleted."
      noIndex
    >
      <Stack sx={styles.root}>
        {
          results
            ? total > 0
              ? (
                  <Stack component="ul" sx={styles.list}>
                    {
                      results.map((item, index) => (
                        <ReportedItem
                          key={`${item.target}/${item.id}`}
                          item={item}
                          order={index}
                          onDismiss={() => dismiss(item)}
                          onDelete={() => remove(item)}
                        />
                      ))
                    }
                  </Stack>
                )
              : <Typography sx={styles.empty}>Nothing has been reported.</Typography>
            : isLoading
              ? <StackSkeleton heights={skeletonHeights} label="Loading reports" />
              : null
        }
        {
          pageCount > 1 && (
            <Pagination
              count={pageCount}
              page={page}
              shape="rounded"
              onChange={(event, number) => setPage(number)}
              sx={styles.pagination}
            />
          )
        }
      </Stack>
    </SectionHubPage>
  );
}

// Who wrote it, what it says and how many reported it, with what an admin can do about it.
function ReportedItem({ item, order, onDismiss, onDelete }) {
  const theme = useTheme();
  const styles = getItemStyles(theme, order);
  const kind = reportKinds[item.target];
  const [isDismissing, setIsDismissing] = useState(false);
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const path = kind.getPath?.(item);

  async function dismiss() {
    setIsDismissing(true);
    try {
      await onDismiss();
    }
    catch {
      setIsDismissing(false);
    }
  }

  async function confirmDelete() {
    setIsDeleting(true);
    try {
      await onDelete();
    }
    catch {
      setIsDeleting(false);
      setIsConfirmingDelete(false);
    }
  }

  return (
    <Box component="li" sx={styles.root}>
      <Box sx={styles.header}>
        <Avatar
          src={item.avatarUrl}
          alt=""
          slotProps={{ img: { referrerPolicy: 'no-referrer' } }}
          sx={styles.avatar}
        />
        <Box sx={styles.byline}>
          <Typography variant="overline" component="p" sx={styles.meta}>
            <UserLink id={item.authorId} name={item.author} />
            <Box component="span" aria-hidden="true" sx={styles.divider}>|</Box>
            {kind.label}
          </Typography>
          <Typography variant="caption" component="p" sx={styles.date}>
            Last reported{' '}
            <time dateTime={toIsoDate(item.lastReportedAt)}>{formatDate(item.lastReportedAt)}</time>
          </Typography>
        </Box>
        <Typography sx={styles.count}>
          {item.reportCount} {item.reportCount === 1 ? 'report' : 'reports'}
        </Typography>
      </Box>
      {
        path
          ? <Link component={RouterLink} to={path} sx={styles.title}>{item.text}</Link>
          : <Typography sx={styles.text}>{item.text}</Typography>
      }
      {
        item.videoId && (
          <ClipPlayer
            clip={{ id: item.id, title: item.text, platform: item.platform, videoId: item.videoId }}
            sx={styles.player}
          />
        )
      }
      <Box sx={styles.actions}>
        <Button
          variant="outlined"
          loading={isDismissing}
          disabled={isDeleting}
          onClick={dismiss}
          sx={styles.button}
        >
          Dismiss
        </Button>
        <Button
          color="error"
          disabled={isDismissing}
          onClick={() => setIsConfirmingDelete(true)}
          sx={styles.button}
        >
          Delete {kind.noun}
        </Button>
      </Box>
      <ConfirmDialog
        open={isConfirmingDelete}
        title={`Delete ${kind.noun}`}
        message={kind.deletion(item)}
        isLoading={isDeleting}
        onConfirm={confirmDelete}
        onCancel={() => setIsConfirmingDelete(false)}
      />
    </Box>
  );
}

function getItemStyles(theme, order) {
  return {
    // A card per report, like a comment thread.
    root: {
      display: 'flex',
      flexDirection: 'column',
      gap: 1.5,
      p: 2,
      bgcolor: theme.tokens.colors.panel,
      border: `1px solid ${theme.tokens.colors.border}`,
      borderRadius: theme.tokens.radius.lg,
      ...entrance(theme, order),
    },
    header: {
      display: 'flex',
      alignItems: 'center',
      gap: 1.5,
    },
    avatar: {
      width: theme.spacing(4),
      height: theme.spacing(4),
      border: `1px solid ${theme.tokens.colors.borderStrong}`,
    },
    byline: {
      flex: 1,
      minWidth: 0,
    },
    meta: {
      display: 'flex',
      flexWrap: 'wrap',
      alignItems: 'center',
      color: theme.palette.text.secondary,
    },
    divider: {
      mx: 0.5,
      color: theme.palette.text.muted,
    },
    date: {
      color: theme.palette.text.muted,
    },
    count: {
      flexShrink: 0,
      fontWeight: 600,
      color: theme.palette.error.main,
    },
    title: {
      typography: 'h5',
      overflowWrap: 'anywhere',
    },
    // Plain text, so the commenter's line breaks are the only formatting it has.
    text: {
      whiteSpace: 'pre-line',
      overflowWrap: 'anywhere',
      lineHeight: 1.6,
    },
    // A reported clip plays here, so admins can judge it without leaving the feed.
    player: {
      overflow: 'hidden',
      border: `1px solid ${theme.palette.divider}`,
      borderRadius: 1,
    },
    actions: {
      display: 'flex',
      flexWrap: 'wrap',
      gap: 1,
    },
    button: {
      minHeight: theme.spacing(theme.tokens.layout.buttonHeight),
    },
  };
}

function getStyles(theme) {
  return {
    root: {
      gap: 3,
    },
    list: {
      gap: 1.5,
      m: 0,
      p: 0,
      listStyle: 'none',
    },
    empty: {
      color: theme.palette.text.secondary,
      ...entrance(theme, 1),
    },
    pagination: {
      alignSelf: 'center',
    },
  };
}
