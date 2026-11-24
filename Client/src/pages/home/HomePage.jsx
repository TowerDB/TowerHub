import { Box, useMediaQuery } from '@mui/material';
import { Feed } from '../../components/feed/Feed';
import { PageMeta } from '../../components/layout/PageMeta';
import { api } from '../../utilities/api/api';
import { getGuideCard } from '../../utilities/content/guides';
import { getNewsCard, newsSorts } from '../../utilities/content/news';
import { useTheme } from '../../utilities/hooks/useTheme';
import { FeaturedClip } from './FeaturedClip';
import { HomeHero } from './HomeHero';

const feedSize = 4;
const mobileFeedSize = 5;

export function HomePage() {
  const theme = useTheme();
  const styles = getStyles();
  // From md the news sits in a narrow column beside the clip, so it stacks. Phones swipe a row.
  const isDesktop = useMediaQuery(theme.breakpoints.up('md'), { noSsr: true });

  return (
    <Box sx={styles.root}>
      <PageMeta />
      <HomeHero />
      <Box sx={styles.spotlight}>
        <FeaturedClip />
        <Feed
          title="Latest News"
          count={mobileFeedSize}
          sortOptions={[newsSorts[0]]}
          list={api.news.list}
          getKey={(article) => article.slug}
          getCard={getNewsCard}
          kind={isDesktop ? 'compact' : 'thumbnail'}
          isVertical={isDesktop}
        />
      </Box>
      <Box sx={styles.feeds}>
        <Feed
          title="Latest Builds"
          to="/builds"
          count={feedSize}
          mobileCount={mobileFeedSize}
          list={api.builds.list}
          getKey={(build) => build.id}
          getCard={(build) => ({ build })}
          kind="build"
        />
        <Feed
          title="Latest Guides"
          to="/guides"
          count={feedSize}
          mobileCount={mobileFeedSize}
          list={api.guides.list}
          getKey={(guide) => guide.id}
          getCard={(guide) => getGuideCard(guide)}
        />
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
    // The clip beside a column of news from md; stacked on phones.
    spotlight: {
      display: 'grid',
      gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'minmax(0, 2fr) minmax(0, 1fr)' },
      gap: 3,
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
