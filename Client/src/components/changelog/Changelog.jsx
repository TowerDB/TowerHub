import { Box, Button, Skeleton, Typography } from '@mui/material';
import { useState } from 'react';
import { ChangelogPatch } from './ChangelogPatch';
import { useApi } from '../../utilities/hooks/useApi';
import { useInView } from '../../utilities/hooks/useInView';
import { useTheme } from '../../utilities/hooks/useTheme';
import { entrance } from '../../utilities/theme/motion';

const pageSize = 5;
const skeletonCount = 2;

// What each patch changed, newest first, as the server derives it from the versions. load(signal)
// runs once, so give the changelog a key to load another subject's. A subject with no recorded
// changes says so. A failed load leaves the section out, since its error already shows a toast.
export function Changelog({ load }) {
  const theme = useTheme();
  const { data: patches, isLoading } = useApi(load);
  const [revealRef, isRevealed] = useInView();
  const styles = getStyles(theme, isRevealed);
  const [visibleCount, setVisibleCount] = useState(pageSize);
  const changed = Array.isArray(patches)
    ? patches.filter((patch) => patch.subjects.some((subject) => (
        subject.isNew || subject.changes.length > 0
      )))
    : [];
  const shown = changed.slice(0, visibleCount);

  return isLoading
    ? <ChangelogSkeleton />
    : Array.isArray(patches)
      ? (
          <Box component="section" ref={revealRef} aria-labelledby="changelog-heading">
            <Typography variant="h2" id="changelog-heading" sx={[styles.heading, styles.reveal(0)]}>
              Changelog
            </Typography>
            {
              changed.length > 0
                ? (
                    <Box component="ol" sx={styles.patches}>
                      {
                        shown.map((patch, index) => (
                          <Box
                            component="li"
                            key={patch.version}
                            sx={styles.reveal(index < pageSize ? index + 1 : index % pageSize)}
                          >
                            <ChangelogPatch patch={patch} />
                          </Box>
                        ))
                      }
                    </Box>
                  )
                : (
                    <Typography sx={[styles.empty, styles.reveal(1)]}>
                      No changes have been recorded.
                    </Typography>
                  )
            }
            {
              shown.length < changed.length && (
                <Button
                  variant="outlined"
                  onClick={() => setVisibleCount(visibleCount + pageSize)}
                  sx={styles.more}
                >
                  Load More
                </Button>
              )
            }
          </Box>
        )
      : null;
}

function ChangelogSkeleton() {
  const theme = useTheme();
  const styles = getStyles(theme);

  return (
    <Box role="progressbar" aria-label="Loading changelog">
      <Typography variant="h2" sx={styles.heading}>Changelog</Typography>
      {
        Array.from({ length: skeletonCount }, (_, index) => (
          <Box key={index} sx={styles.skeletonPatch}>
            <Skeleton variant="text" sx={styles.skeletonVersion} />
            <Box sx={styles.skeletonSubject}>
              <Skeleton variant="rectangular" sx={styles.skeletonIcon} />
              <Box sx={styles.skeletonText}>
                <Skeleton variant="text" sx={styles.skeletonName} />
                <Skeleton variant="text" sx={styles.skeletonChange} />
              </Box>
            </Box>
          </Box>
        ))
      }
    </Box>
  );
}

function getStyles(theme, isRevealed) {
  return {
    // Hidden until the changelog scrolls into view, then each patch rises in its turn.
    reveal: (order) => (isRevealed ? entrance(theme, order) : { opacity: 0 }),
    heading: {
      mb: { xs: 2, md: 3 },
    },
    patches: {
      m: 0,
      p: 0,
      listStyle: 'none',
    },
    empty: {
      color: theme.palette.text.secondary,
    },
    more: {
      minHeight: theme.spacing(theme.tokens.layout.buttonHeight),
    },
    skeletonPatch: {
      mb: { xs: 4, md: 5 },
    },
    // Sized by the same type styles as the text they stand in for.
    skeletonVersion: {
      typography: 'h4',
      width: theme.spacing(16),
    },
    skeletonSubject: {
      display: 'flex',
      gap: 1.5,
      mt: 2,
    },
    skeletonIcon: {
      flexShrink: 0,
      width: theme.spacing(6),
      height: theme.spacing(6),
      borderRadius: theme.tokens.radius.sm,
    },
    skeletonText: {
      flex: 1,
    },
    skeletonName: {
      typography: 'h6',
      width: '40%',
    },
    skeletonChange: {
      typography: 'body2',
      width: '60%',
    },
  };
}
