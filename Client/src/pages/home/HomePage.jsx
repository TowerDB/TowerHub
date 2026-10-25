import { Box } from '@mui/material';
import { Feed } from '../../components/feed/Feed';
import { PageMeta } from '../../components/layout/PageMeta';
import { api } from '../../utilities/api';
import { getGuideCard } from '../../utilities/guides';
import { getNewsCard, newsSorts } from '../../utilities/news';
import { HomeExplore } from './HomeExplore';
import { HomeHero } from './HomeHero';

const feedSize = 5;
// Phones and tablets show fewer, so each feed stays short.
const compactFeedSize = 3;

export function HomePage() {
  const styles = getStyles();

  return (
    <Box sx={styles.root}>
      <PageMeta />
      <HomeHero />
      <Box sx={styles.feeds}>
        <Feed
          title="Featured Guides"
          to="/guides"
          count={feedSize}
          compactCount={compactFeedSize}
          initialSort="trending"
          list={api.guides.list}
          getKey={(guide) => guide.id}
          getCard={getGuideCard}
        />
        <Feed
          title="Featured Builds"
          to="/builds"
          count={feedSize}
          compactCount={compactFeedSize}
          initialSort="trending"
          list={api.builds.list}
          getKey={(build) => build.id}
          getCard={(build) => ({ build })}
          kind="build"
        />
        <Feed
          title="Latest News"
          to="/news"
          count={feedSize}
          compactCount={compactFeedSize}
          sortOptions={newsSorts}
          list={api.news.list}
          getKey={(article) => article.slug}
          getCard={getNewsCard}
        />
        <HomeExplore />
      </Box>
    </Box>
  );
}

function getStyles() {
  return {
    root: {
      display: 'flex',
      flexDirection: 'column',
      gap: { xs: 3, md: 4 },
    },
    // Closer than the hero is to them. Each feed already ends in its View all link, which adds
    // space before the next.
    feeds: {
      display: 'flex',
      flexDirection: 'column',
      gap: { xs: 1.5, md: 2.5 },
    },
  };
}
