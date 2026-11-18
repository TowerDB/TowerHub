import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import { Box, Button, Divider, Skeleton, Stack, Typography } from '@mui/material';
import { Link as RouterLink, useNavigate, useParams, useSearchParams } from 'react-router';
import { ArticleControls } from '../../components/articles/ArticleControls';
import { CommentSection } from '../../components/comments/CommentSection';
import { MarkdownBody } from '../../components/markdown/MarkdownBody';
import { PageMeta } from '../../components/layout/PageMeta';
import { api } from '../../utilities/api/api';
import { formatDate, toIsoDate } from '../../utilities/content/date';
import { getCoverImage } from '../../utilities/content/news';
import { useApi } from '../../utilities/hooks/useApi';
import { useCurrentUser } from '../../utilities/hooks/useCurrentUser';
import { useTheme } from '../../utilities/hooks/useTheme';
import { entrance } from '../../utilities/theme/motion';
import { NotFoundPage } from '../errors/NotFoundPage';
import { NewsForm } from './NewsForm';

export function NewsArticlePage() {
  const theme = useTheme();
  const styles = getStyles(theme);
  const { slug } = useParams();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { data: article, error, isLoading, setData: setArticle } = useApi(
    (signal) => api.news.get(slug, signal),
    slug,
  );
  const { user } = useCurrentUser();
  // The API says only an admin reading one of TowerHub's own articles can edit it.
  const canEdit = Boolean(article?.canEdit && user);
  const isEditing = canEdit && searchParams.has('edit');

  function startEditing() {
    setSearchParams({ edit: 'true' });
  }

  function stopEditing() {
    setSearchParams({}, { replace: true });
  }

  function saved(savedArticle) {
    setArticle(savedArticle);
    stopEditing();
  }

  async function deleteArticle() {
    await api.news.remove(article.id);
    navigate('/news');
  }

  return error?.status === 404
    ? <NotFoundPage />
    : (
        <Stack sx={[styles.root, isEditing && styles.editing]}>
          <PageMeta title={article?.title} description={article?.summary} />
          <Box sx={styles.toolbar}>
            <Button component={RouterLink} to="/news" startIcon={<ArrowBackIcon />} sx={styles.button}>
              All news
            </Button>
            {
              canEdit && !isEditing && (
                <ArticleControls
                  title={article.title}
                  noun="article"
                  onEdit={startEditing}
                  onDelete={deleteArticle}
                />
              )
            }
          </Box>
          {
            isLoading
              ? <ArticleSkeleton />
              : article
                ? isEditing
                  ? <NewsForm article={article} onSaved={saved} onCancel={stopEditing} />
                  : (
                      <>
                        <Article article={article} />
                        <CommentSection target="news" targetId={article.id} />
                      </>
                    )
                : null
          }
        </Stack>
      );
}

function Article({ article }) {
  const theme = useTheme();
  const styles = getStyles(theme);

  return (
    <Box component="article" aria-labelledby="news-title">
      <Box
        component="img"
        src={getCoverImage(article)}
        alt=""
        referrerPolicy="no-referrer"
        sx={styles.cover}
      />
      <Typography variant="overline" component="p" sx={styles.meta}>
        <time dateTime={toIsoDate(article.publishedAt)}>{formatDate(article.publishedAt)}</time>
      </Typography>
      <Typography variant="overline" component="p" sx={styles.meta}>{article.author}</Typography>
      <Typography variant="h1" id="news-title" sx={styles.title}>{article.title}</Typography>
      <Divider component="div" sx={styles.divider} />
      <Box sx={styles.body}>
        <MarkdownBody markdown={article.body} />
      </Box>
    </Box>
  );
}

function ArticleSkeleton() {
  const theme = useTheme();
  const styles = getStyles(theme);

  return (
    <Stack role="progressbar" aria-label="Loading article" sx={styles.skeleton}>
      <Skeleton variant="rounded" sx={styles.skeletonCover} />
      <Box>
        <Skeleton variant="text" sx={styles.skeletonMeta} />
        <Skeleton variant="text" sx={styles.skeletonMeta} />
      </Box>
      <Skeleton variant="text" sx={styles.skeletonTitle} />
      <Skeleton variant="rounded" sx={styles.skeletonBody} />
    </Stack>
  );
}

function getStyles(theme) {
  return {
    root: {
      gap: 3,
      maxWidth: theme.tokens.layout.readingWidth,
      mx: 'auto',
    },
    // The editor sets its own width, with room for the formatting toolbar beside it.
    editing: {
      maxWidth: 'none',
      mx: 0,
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
    cover: {
      ...entrance(theme, 1),
      display: 'block',
      width: '100%',
      aspectRatio: '16 / 9',
      mb: 3,
      objectFit: 'cover',
      border: `1px solid ${theme.palette.divider}`,
      borderRadius: 1,
    },
    meta: {
      color: theme.palette.text.secondary,
      ...entrance(theme, 2),
    },
    title: {
      mt: 1.5,
      overflowWrap: 'anywhere',
      ...entrance(theme, 3),
    },
    divider: {
      mt: 2,
      mb: 3,
      ...entrance(theme, 3),
    },
    body: entrance(theme, 4),
    // An article runs far longer than its skeleton, so the footer starts below the fold.
    skeleton: {
      gap: 2,
      minHeight: '100dvh',
    },
    skeletonCover: {
      width: '100%',
      height: 'auto',
      aspectRatio: '16 / 9',
    },
    skeletonMeta: {
      typography: 'overline',
      width: '40%',
    },
    skeletonTitle: {
      typography: 'h1',
    },
    skeletonBody: {
      height: theme.spacing(40),
      mt: 3,
    },
  };
}
