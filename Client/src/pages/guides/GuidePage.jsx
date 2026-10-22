import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import DeleteIcon from '@mui/icons-material/Delete';
import EditIcon from '@mui/icons-material/Edit';
import { Box, Button, Chip, Divider, Skeleton, Stack, Typography } from '@mui/material';
import { useState } from 'react';
import { Link as RouterLink, useNavigate, useParams, useSearchParams } from 'react-router';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { MarkdownBody } from '../../components/markdown/MarkdownBody';
import { PageMeta } from '../../components/PageMeta';
import { formatDate, toIsoDate } from '../../utilities/date';
import { api } from '../../utilities/api';
import { useApi } from '../../utilities/hooks/useApi';
import { useCurrentUser } from '../../utilities/hooks/useCurrentUser';
import { useTheme } from '../../utilities/hooks/useTheme';
import { NotFoundPage } from '../errors/NotFoundPage';
import { GuideForm } from './GuideForm';

export function GuidePage() {
  const theme = useTheme();
  const styles = getStyles(theme);
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { data: guide, error, isLoading, setData: setGuide } = useApi(
    (signal) => api.guides.get(id, signal),
    id,
  );
  const isMissing = error?.status === 404;
  const { user } = useCurrentUser();
  const canEdit = Boolean(guide?.canEdit && user);
  const isEditing = canEdit && searchParams.has('edit');
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  function startEditing() {
    setSearchParams({ edit: 'true' });
  }

  function stopEditing() {
    setSearchParams({}, { replace: true });
  }

  function saved(savedGuide) {
    setGuide(savedGuide);
    stopEditing();
  }

  async function confirmDelete() {
    setIsDeleting(true);
    try {
      await api.guides.remove(id);
      navigate('/guides');
    }
    catch {
      setIsDeleting(false);
      setIsConfirmingDelete(false);
    }
  }

  return isMissing
    ? <NotFoundPage />
    : (
        <Stack sx={styles.root}>
          <PageMeta title={guide?.title} description={guide?.summary} />
          <Box sx={styles.toolbar}>
            <Button component={RouterLink} to="/guides" startIcon={<ArrowBackIcon />} sx={styles.button}>
              All guides
            </Button>
            {
              canEdit && !isEditing && (
                <Box sx={styles.actions}>
                  <Button onClick={startEditing} startIcon={<EditIcon />} sx={styles.button}>
                    Edit
                  </Button>
                  <Button
                    color="error"
                    startIcon={<DeleteIcon />}
                    onClick={() => setIsConfirmingDelete(true)}
                    sx={styles.button}
                  >
                    Delete
                  </Button>
                </Box>
              )
            }
          </Box>
          <ConfirmDialog
            open={isConfirmingDelete}
            title="Delete guide"
            message={`Delete "${guide?.title}"? This can't be undone.`}
            isLoading={isDeleting}
            onConfirm={confirmDelete}
            onCancel={() => setIsConfirmingDelete(false)}
          />
          {
            isLoading
              ? <GuideSkeleton />
              : guide
                ? isEditing
                  ? <GuideForm guide={guide} onSaved={saved} onCancel={stopEditing} />
                  : <GuideArticle guide={guide} />
                : null
          }
        </Stack>
      );
}

function GuideArticle({ guide }) {
  const theme = useTheme();
  const styles = getStyles(theme);

  return (
    <Box component="article" aria-labelledby="guide-title">
      <Typography variant="overline" component="p" sx={styles.meta}>
        <time dateTime={toIsoDate(guide.publishedAt)}>{formatDate(guide.publishedAt)}</time>
        <Box component="span" aria-hidden="true"> - </Box>
        {guide.author}
        <Box component="span" aria-hidden="true"> - </Box>
        {guide.readingMinutes} min read
        {
          guide.updatedAt && (
            <>
              <Box component="span" aria-hidden="true"> - </Box>
              Updated{' '}
              <time dateTime={toIsoDate(guide.updatedAt)}>{formatDate(guide.updatedAt)}</time>
            </>
          )
        }
      </Typography>
      <Typography variant="h1" id="guide-title" sx={styles.title}>{guide.title}</Typography>
      <Typography sx={styles.summary}>{guide.summary}</Typography>
      {
        guide.eternal
          ? (
              <Chip
                component={RouterLink}
                to={`/eternals/${guide.eternal.slug}`}
                clickable
                label={guide.eternal.name}
                variant="outlined"
                sx={styles.chip}
              />
            )
          : <Chip label="General" variant="outlined" sx={styles.chip} />
      }
      <Divider component="div" sx={styles.divider} />
      <MarkdownBody markdown={guide.body} />
    </Box>
  );
}

function GuideSkeleton() {
  const theme = useTheme();
  const styles = getStyles(theme);

  return (
    <Stack role="progressbar" aria-label="Loading guide" sx={styles.skeleton}>
      <Skeleton variant="text" sx={styles.skeletonMeta} />
      <Skeleton variant="text" sx={styles.skeletonTitle} />
      <Skeleton variant="text" sx={styles.skeletonSummary} />
      <Skeleton variant="rounded" sx={styles.skeletonBody} />
    </Stack>
  );
}

function getStyles(theme) {
  return {
    root: {
      gap: 3,
      maxWidth: theme.tokens.layout.readingWidth,
    },
    toolbar: {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      // Lines the back arrow up with the text below, past the button's own padding.
      ml: -1,
    },
    actions: {
      display: 'flex',
      gap: 1,
    },
    button: {
      minHeight: theme.spacing(5.5),
    },
    meta: {
      color: theme.palette.text.secondary,
    },
    title: {
      mt: 1.5,
      overflowWrap: 'anywhere',
    },
    summary: {
      mt: 2,
      color: theme.palette.text.secondary,
      lineHeight: 1.65,
    },
    chip: {
      mt: 2.5,
    },
    divider: {
      mt: 4,
      mb: 3,
    },
    skeleton: {
      gap: 2,
    },
    skeletonMeta: {
      typography: 'overline',
      width: '40%',
    },
    skeletonTitle: {
      typography: 'h1',
    },
    skeletonSummary: {
      typography: 'body1',
      width: '80%',
    },
    skeletonBody: {
      height: theme.spacing(40),
      mt: 3,
    },
  };
}
