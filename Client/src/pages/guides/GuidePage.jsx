import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import { Box, Button, Divider, Link, Skeleton, Stack, Typography } from '@mui/material';
import { Link as RouterLink, useNavigate, useParams, useSearchParams } from 'react-router';
import { ArticleControls } from '../../components/articles/ArticleControls';
import { ReportButton } from '../../components/buttons/ReportButton';
import { CommentSection } from '../../components/comments/CommentSection';
import { MarkdownBody } from '../../components/markdown/MarkdownBody';
import { PageMeta } from '../../components/layout/PageMeta';
import { RatingAverage } from '../../components/ratings/RatingAverage';
import { formatDate, toIsoDate } from '../../utilities/content/date';
import { canReport } from '../../utilities/content/permissions';
import { api } from '../../utilities/api/api';
import { useApi } from '../../utilities/hooks/useApi';
import { useCurrentUser } from '../../utilities/hooks/useCurrentUser';
import { useRating } from '../../utilities/hooks/useRating';
import { useTheme } from '../../utilities/hooks/useTheme';
import { entrance } from '../../utilities/theme/motion';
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

  async function deleteGuide() {
    await api.guides.remove(id);
    navigate('/guides');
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
              canEdit
                ? !isEditing && (
                    <ArticleControls
                      title={guide.title}
                      noun="guide"
                      onEdit={startEditing}
                      onDelete={deleteGuide}
                    />
                  )
                : guide && canReport(user, guide.authorId) && (
                  <ReportButton target="Guides" id={guide.id} noun="guide" sx={styles.button} />
                )
            }
          </Box>
          {
            isLoading
              ? <GuideSkeleton />
              : guide
                ? isEditing
                  ? <GuideForm guide={guide} onSaved={saved} onCancel={stopEditing} />
                  : (
                      <>
                        <GuideArticle guide={guide} />
                        <CommentSection target="guides" targetId={guide.id} />
                      </>
                    )
                : null
          }
        </Stack>
      );
}

function GuideArticle({ guide }) {
  const theme = useTheme();
  const styles = getStyles(theme);
  const rating = useRating('guides', guide.id);

  return (
    <Box component="article" aria-labelledby="guide-title">
      <Typography variant="overline" component="p" sx={styles.meta}>
        <time dateTime={toIsoDate(guide.publishedAt)}>{formatDate(guide.publishedAt)}</time>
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
      <Typography variant="overline" component="p" sx={styles.byline}>
        <Link component={RouterLink} to={`/users/${guide.authorId}`} color="inherit">{guide.author}</Link>
        <Box component="span" aria-hidden="true"> - </Box>
        {guide.readingMinutes} min read
      </Typography>
      <Typography variant="h1" id="guide-title" sx={styles.title}>{guide.title}</Typography>
      <Typography sx={styles.summary}>{guide.summary}</Typography>
      <Box sx={styles.categoryRow}>
        {
          guide.eternal
            ? (
                <Box component={RouterLink} to={`/eternals/${guide.eternal.slug}`} sx={[styles.category, styles.categoryLink]}>
                  {guide.eternal.name}
                </Box>
              )
            : <Box sx={styles.category}>General</Box>
        }
        <RatingAverage rating={rating} target="guides" targetId={guide.id} noun="guide" />
      </Box>
      <Divider component="div" sx={styles.divider} />
      <Box sx={styles.body}>
        <MarkdownBody markdown={guide.body} />
      </Box>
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
    },
    toolbar: {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      // Lines the back arrow up with the text below, past the button's own padding.
      ml: -1,
      ...entrance(theme, 0),
    },
    button: {
      minHeight: theme.spacing(theme.tokens.layout.buttonHeight),
    },
    meta: {
      mt: -1,
      color: theme.palette.text.secondary,
      ...entrance(theme, 1),
    },
    byline: {
      mt: 1,
      color: theme.palette.text.secondary,
      ...entrance(theme, 1),
    },
    title: {
      mt: 1.5,
      overflowWrap: 'anywhere',
      ...entrance(theme, 2),
    },
    summary: {
      mt: 1.5,
      color: theme.palette.text.secondary,
      lineHeight: 1.65,
      ...entrance(theme, 3),
    },
    // The eternal on the left and the rating on the right, or under it on a narrow screen.
    categoryRow: {
      display: 'flex',
      flexWrap: 'wrap',
      alignItems: 'flex-end',
      justifyContent: 'space-between',
      gap: 1,
      mt: 1,
      ...entrance(theme, 3),
    },
    category: {
      ...theme.typography.overline,
      display: 'inline-flex',
      alignItems: 'center',
      px: 1,
      py: 0.25,
      borderRadius: theme.tokens.radius.sm,
      bgcolor: theme.palette.background.default,
      border: `1px solid ${theme.palette.divider}`,
      color: theme.palette.secondary.main,
    },
    categoryLink: {
      'textDecoration': 'none',
      '&:hover': {
        borderColor: theme.palette.secondary.main,
      },
    },
    divider: {
      mt: 1.5,
      mb: 3,
      ...entrance(theme, 3),
    },
    body: entrance(theme, 4),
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
