import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import { Box, Button, Divider, Skeleton, Stack, Typography } from '@mui/material';
import { Link as RouterLink, useParams } from 'react-router';
import fallbackImage from '../../assets/fallback.webp';
import { CommentSection } from '../../components/comments/CommentSection';
import { MarkdownBody } from '../../components/markdown/MarkdownBody';
import { PageMeta } from '../../components/layout/PageMeta';
import { api } from '../../utilities/api/api';
import { formatDate, toIsoDate } from '../../utilities/content/date';
import { useApi } from '../../utilities/hooks/useApi';
import { useTheme } from '../../utilities/hooks/useTheme';
import { entrance } from '../../utilities/theme/motion';
import { NotFoundPage } from '../errors/NotFoundPage';

export function NewsArticlePage() {
  const theme = useTheme();
  const styles = getStyles(theme);
  const { slug } = useParams();
  const { data: article, error, isLoading } = useApi(
    (signal) => api.news.get(slug, signal),
    slug,
  );

  return error?.status === 404
    ? <NotFoundPage />
    : (
        <Stack sx={styles.root}>
          <PageMeta title={article?.title} description={article?.summary} />
          <Box sx={styles.toolbar}>
            <Button component={RouterLink} to="/news" startIcon={<ArrowBackIcon />} sx={styles.button}>
              All news
            </Button>
          </Box>
          {
            isLoading
              ? <ArticleSkeleton />
              : article
                ? (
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
        src={article.imageUrl || fallbackImage}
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
    toolbar: {
      display: 'flex',
      alignItems: 'center',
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
    skeleton: {
      gap: 2,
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
