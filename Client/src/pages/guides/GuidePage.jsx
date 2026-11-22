import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import { useRef } from 'react';
import { Box, Button, Divider, Skeleton, Stack, Typography } from '@mui/material';
import { Link as RouterLink, useNavigate, useParams, useSearchParams } from 'react-router';
import { ArticleControls } from '../../components/articles/ArticleControls';
import { TableOfContents } from '../../components/articles/TableOfContents';
import { ReportButton } from '../../components/buttons/ReportButton';
import { CommentSection } from '../../components/comments/CommentSection';
import { MarkdownBody } from '../../components/markdown/MarkdownBody';
import { PageMeta } from '../../components/layout/PageMeta';
import { RatingAverage } from '../../components/ratings/RatingAverage';
import { UserLink } from '../../components/users/UserLink';
import { formatDate, toIsoDate } from '../../utilities/content/date';
import { findHeadings } from '../../utilities/content/headings';
import { canReport } from '../../utilities/content/permissions';
import { api } from '../../utilities/api/api';
import { useApi } from '../../utilities/hooks/useApi';
import { useCurrentUser } from '../../utilities/hooks/useCurrentUser';
import { useRating } from '../../utilities/hooks/useRating';
import { useTheme } from '../../utilities/hooks/useTheme';
import { entrance } from '../../utilities/theme/motion';
import { NotFoundPage } from '../errors/NotFoundPage';
import { GuideForm } from './GuideForm';
import { findGuideTemplate } from './templates/guideTemplates';

export function GuidePage() {
  const theme = useTheme();
  const styles = getStyles(theme);
  const { slug } = useParams();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { data: guide, error, isLoading, setData: setGuide } = useApi(
    (signal) => api.guides.get(slug, signal),
    slug,
  );
  const isMissing = error?.status === 404;
  const { user } = useCurrentUser();
  const canEdit = Boolean(guide?.canEdit && user);
  // A draft has no page of its own: only its author gets it, and they get the editor.
  const isDraft = Boolean(guide && !guide.isPublished);
  const isEditing = isDraft || (canEdit && searchParams.has('edit'));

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
    await api.guides.remove(guide.slug);
    navigate(isDraft ? '/profile' : '/guides');
  }

  return isMissing
    ? <NotFoundPage />
    : (
        <Stack sx={styles.root}>
          <PageMeta title={guide?.title} description={guide?.summary} noIndex={isDraft} />
          <Box sx={styles.toolbar}>
            <Button component={RouterLink} to="/guides" startIcon={<ArrowBackIcon />} sx={styles.button}>
              All guides
            </Button>
            {
              canEdit
                ? (!isEditing || isDraft) && (
                    <ArticleControls
                      title={guide.title}
                      noun={isDraft ? 'draft' : 'guide'}
                      onEdit={isEditing ? undefined : startEditing}
                      onDelete={guide.canDelete ? deleteGuide : undefined}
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
                  ? (
                      <GuideForm
                        guide={guide}
                        subcategory={findGuideTemplate(guide).value}
                        onSaved={saved}
                        onDraftSaved={setGuide}
                        onCancel={isDraft ? () => navigate('/profile') : stopEditing}
                      />
                    )
                  : (
                      <GuideArticle guide={guide}>
                        <CommentSection target="guides" targetId={guide.id} />
                      </GuideArticle>
                    )
                : null
          }
        </Stack>
      );
}

// The comments go inside the body's row, so the contents can stay on screen through them too.
function GuideArticle({ guide, children }) {
  const theme = useTheme();
  const styles = getStyles(theme);
  const rating = useRating('guides', guide.id);
  const headings = findHeadings(guide.body);
  const headingRefs = useRef(new Map());

  return (
    <Box component="article" aria-labelledby="guide-title">
      <Typography variant="overline" component="p" sx={styles.meta}>
        <time dateTime={toIsoDate(guide.publishedAt)}>{formatDate(guide.publishedAt)}</time>
        {
          guide.updatedAt && toIsoDate(guide.updatedAt) !== toIsoDate(guide.publishedAt) && (
            <>
              <Box component="span" aria-hidden="true"> - </Box>
              Updated{' '}
              <time dateTime={toIsoDate(guide.updatedAt)}>{formatDate(guide.updatedAt)}</time>
            </>
          )
        }
      </Typography>
      <Typography variant="overline" component="p" sx={styles.byline}>
        <UserLink id={guide.authorId} name={guide.author} badge={guide.authorBadge} />
        <Box component="span" aria-hidden="true"> - </Box>
        {guide.readingMinutes} min read
      </Typography>
      <Typography variant="h1" id="guide-title" sx={styles.title}>{guide.title}</Typography>
      <Box sx={styles.summaryRow}>
        <Typography sx={styles.summary}>{guide.summary}</Typography>
        <RatingAverage rating={rating} target="guides" targetId={guide.id} noun="guide" />
      </Box>
      <Divider component="div" sx={styles.divider} />
      <Box sx={styles.body}>
        {
          headings.length > 1 && (
            <TableOfContents headings={headings} headingRefs={headingRefs} />
          )
        }
        <Box sx={styles.content}>
          <MarkdownBody markdown={guide.body} headingRefs={headingRefs} />
          <Box sx={styles.comments}>{children}</Box>
        </Box>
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
    // The rating sits under the summary on a phone, and beside its last line from sm up.
    summaryRow: {
      display: 'flex',
      flexDirection: { xs: 'column', sm: 'row' },
      alignItems: { sm: 'flex-end' },
      gap: { xs: 1, sm: 3 },
      mt: 1.5,
      ...entrance(theme, 3),
    },
    summary: {
      flex: { sm: 1 },
      minWidth: 0,
      color: theme.palette.text.secondary,
      lineHeight: 1.65,
    },
    divider: {
      mt: 1.5,
      mb: 3,
      ...entrance(theme, 3),
    },
    // The contents sit above the text on a phone, and beside it from md up.
    body: {
      position: 'relative',
      display: 'flex',
      flexDirection: { xs: 'column', md: 'row' },
      gap: { xs: 3, md: 6 },
      ...entrance(theme, 4),
    },
    content: {
      flex: 1,
      minWidth: 0,
    },
    comments: {
      mt: 3,
    },
    // A guide runs far longer than its skeleton, so the footer starts below the fold.
    skeleton: {
      gap: 2,
      minHeight: '100dvh',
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
