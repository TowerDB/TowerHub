import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import { Box, Button, Divider, Skeleton, Stack, Typography } from '@mui/material';
import { Link as RouterLink, useParams, useSearchParams } from 'react-router';
import { BuildWarnings } from '../../components/builds/BuildWarnings';
import { ReportButton } from '../../components/buttons/ReportButton';
import { CommentSection } from '../../components/comments/CommentSection';
import { PageMeta } from '../../components/layout/PageMeta';
import { MarkdownBody } from '../../components/markdown/MarkdownBody';
import { CardSkeleton } from '../../components/skeletons/CardSkeleton';
import { api } from '../../utilities/api/api';
import { canReport } from '../../utilities/content/permissions';
import { describeBuild } from '../../utilities/game/builds';
import { useApi } from '../../utilities/hooks/useApi';
import { useCurrentUser } from '../../utilities/hooks/useCurrentUser';
import { useRating } from '../../utilities/hooks/useRating';
import { useTheme } from '../../utilities/hooks/useTheme';
import { NotFoundPage } from '../errors/NotFoundPage';
import { BuildControls } from './BuildControls';
import { BuildForm } from './BuildForm';
import { BuildHeader } from './BuildHeader';
import { BuildLoadout } from './BuildLoadout';
import { BuildSetBonuses } from './BuildSetBonuses';

const skeletonIconCount = 6;

export function BuildPage() {
  const theme = useTheme();
  const styles = getStyles(theme);
  const { slug } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const { data: build, error, isLoading, setData: setBuild } = useApi(
    (signal) => api.builds.get(slug, signal),
    slug,
  );
  const isMissing = error?.status === 404;
  const { user } = useCurrentUser();
  const canEdit = Boolean(build?.canEdit && user);
  const isEditing = canEdit && searchParams.has('edit');

  function startEditing() {
    setSearchParams({ edit: 'true' });
  }

  function stopEditing() {
    setSearchParams({}, { replace: true });
  }

  function saved(savedBuild) {
    setBuild(savedBuild);
    stopEditing();
  }

  return isMissing
    ? <NotFoundPage />
    : (
        <Stack sx={styles.root}>
          <PageMeta title={build?.name} description={build ? describeBuild(build) : undefined} />
          <Box sx={styles.toolbar}>
            <Button component={RouterLink} to="/builds" startIcon={<ArrowBackIcon />} sx={styles.button}>
              All builds
            </Button>
            {
              canEdit
                ? !isEditing && (
                    <BuildControls id={build.id} name={build.name} onEdit={startEditing} />
                  )
                : build && canReport(user, build.authorId) && (
                  <ReportButton target="Builds" id={build.id} noun="build" sx={styles.button} />
                )
            }
          </Box>
          {
            isLoading
              ? <BuildSkeleton />
              : build
                ? isEditing
                  ? <BuildForm build={build} onSaved={saved} onCancel={stopEditing} />
                  : <BuildArticle build={build} />
                : null
          }
        </Stack>
      );
}

function BuildArticle({ build }) {
  const theme = useTheme();
  const styles = getStyles(theme);
  const rating = useRating('builds', build.id);

  return (
    <Stack component="article" aria-labelledby="build-name" sx={styles.article}>
      <BuildHeader build={build} rating={rating} />
      <Divider sx={styles.divider} />
      <BuildWarnings build={build} sx={styles.warnings} />
      <BuildLoadout loadout={build.loadout} />
      <BuildSetBonuses setBonuses={build.setBonuses} />
      <Box component="section" aria-labelledby="summary-heading">
        <Typography variant="h2" id="summary-heading" sx={styles.heading}>Summary</Typography>
        <Box sx={styles.summary}>
          <MarkdownBody markdown={build.summary} />
        </Box>
      </Box>
      <CommentSection target="builds" targetId={build.id} />
    </Stack>
  );
}

function BuildSkeleton() {
  const theme = useTheme();
  const styles = getStyles(theme);

  return (
    <Stack role="progressbar" aria-label="Loading build" sx={[styles.article, styles.skeleton]}>
      <Box>
        <Skeleton variant="text" sx={styles.skeletonMeta} />
        <Skeleton variant="text" sx={styles.skeletonMeta} />
        <Skeleton variant="text" sx={styles.skeletonTitle} />
        <Skeleton variant="rounded" sx={styles.skeletonChips} />
      </Box>
      <Box>
        <Skeleton variant="text" sx={styles.skeletonHeading} />
        <Box sx={styles.skeletonIcons}>
          {
            Array.from({ length: skeletonIconCount }, (_, index) => (
              <Skeleton key={index} variant="rectangular" sx={styles.skeletonIcon} />
            ))
          }
        </Box>
        <CardSkeleton lines={6} />
      </Box>
    </Stack>
  );
}

function getStyles(theme) {
  return {
    root: {
      gap: 1,
    },
    toolbar: {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      // Lines the back arrow up with the text below, past the button's own padding.
      ml: -1,
    },
    button: {
      minHeight: theme.spacing(theme.tokens.layout.buttonHeight),
    },
    article: {
      gap: theme.tokens.layout.sectionGap,
    },
    // Shrinks the gap below the alerts to a quarter. Above, the divider has already halved it, so
    // this takes it down to a quarter from there.
    warnings: {
      mt: { xs: -1, md: -1.5 },
      mb: { xs: -3, md: -4.5 },
    },
    // Halves the article's gap above and below it.
    divider: {
      my: { xs: -2, md: -3 },
    },
    heading: {
      mb: { xs: 2, md: 3 },
    },
    summary: {
      maxWidth: theme.tokens.layout.readingWidth,
    },
    // A build runs far longer than its skeleton, so the footer starts below the fold and the loaded
    // page doesn't push it down in view.
    skeleton: {
      minHeight: '100dvh',
    },
    skeletonMeta: {
      typography: 'overline',
      width: theme.spacing(30),
      maxWidth: '100%',
    },
    skeletonTitle: {
      typography: 'h1',
      width: '60%',
    },
    skeletonChips: {
      width: theme.spacing(24),
      height: theme.spacing(3),
      mt: 1,
    },
    skeletonHeading: {
      typography: 'h2',
      width: theme.spacing(20),
      mb: { xs: 2, md: 3 },
    },
    skeletonIcons: {
      display: 'flex',
      flexWrap: 'wrap',
      gap: 1.5,
      mb: 1.5,
    },
    skeletonIcon: {
      width: theme.spacing(8),
      height: theme.spacing(8),
      borderRadius: theme.tokens.radius.sm,
    },
  };
}
