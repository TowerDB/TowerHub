import { Box, Stack, Typography } from '@mui/material';
import { useParams } from 'react-router';
import { Card } from '../../components/cards/Card';
import { Changelog } from '../../components/changelog/Changelog';
import { Feed } from '../../components/feed/Feed';
import { ItemAbilities } from '../../components/items/ItemAbilities';
import { PageMeta } from '../../components/layout/PageMeta';
import { ShowcaseRow } from '../../components/items/ShowcaseRow';
import { api } from '../../utilities/api/api';
import { useAppContext } from '../../utilities/hooks/useAppContext';
import { useInView } from '../../utilities/hooks/useInView';
import { usePreloadedVideos } from '../../utilities/hooks/usePreloadedVideos';
import { useTheme } from '../../utilities/hooks/useTheme';
import { entrance } from '../../utilities/theme/motion';
import { NotFoundPage } from '../errors/NotFoundPage';
import { ItemPageHeader } from './ItemPageHeader';
import { getItemVideo } from '../../utilities/game/gameArt';

const feedSize = 4;
// Phones and tablets show fewer, so the feed stays short.
const compactFeedSize = 3;

export function ItemPage() {
  const theme = useTheme();
  const [revealRef, isRevealed] = useInView();
  const styles = getStyles(theme, isRevealed);
  const { slug } = useParams();
  const { items, eternals, isLoading } = useAppContext();
  const item = items?.find((candidate) => candidate.slug === slug);
  const eternal = eternals?.find((candidate) => candidate.slug === item?.eternalSlug);
  const videoUrl = getItemVideo(slug);
  const playableUrl = usePreloadedVideos(videoUrl ? [videoUrl] : [], videoUrl)[videoUrl];

  return items && !item
    ? <NotFoundPage />
    : (
        <Stack sx={styles.root}>
          <PageMeta title={item?.name} description={item?.lore} />
          <ItemPageHeader slug={slug} item={item} eternal={eternal} isLoading={isLoading} />
          {
            item?.abilities.length > 0 && (
              <Box component="section" ref={revealRef} aria-labelledby="abilities-heading">
                <Typography variant="h2" id="abilities-heading" sx={[styles.heading, styles.reveal(0)]}>
                  Abilities
                </Typography>
                <Box sx={styles.reveal(1)}>
                  <ShowcaseRow videoUrl={playableUrl} isLoading={Boolean(videoUrl) && !playableUrl}>
                    <Card id={`item-${item.slug}`}>
                      <ItemAbilities item={item} />
                    </Card>
                  </ShowcaseRow>
                </Box>
              </Box>
            )
          }
          {
            item && (
              <>
                <Feed
                  key={`builds-${slug}`}
                  title="Builds"
                  to={`/builds?item=${encodeURIComponent(slug)}`}
                  count={feedSize}
                  compactCount={compactFeedSize}
                  initialSort="trending"
                  loadingLabel="Loading builds"
                  list={(query, signal) => api.builds.list({ ...query, item: slug }, signal)}
                  getKey={(build) => build.id}
                  getCard={(build) => ({ build })}
                  kind="build"
                />
                <Changelog key={slug} load={(signal) => api.items.changelog(slug, signal)} />
              </>
            )
          }
        </Stack>
      );
}

function getStyles(theme, isRevealed) {
  return {
    // Hidden until the abilities scroll into view, then each part rises in its turn.
    reveal: (order) => (isRevealed ? entrance(theme, order) : { opacity: 0 }),
    root: {
      gap: theme.tokens.layout.sectionGap,
    },
    heading: {
      mb: { xs: 2, md: 3 },
    },
  };
}
