import { Box } from '@mui/material';
import { Feed } from '../../components/feed/Feed';
import { PageMeta } from '../../components/PageMeta';
import { api } from '../../utilities/api';
import { getGuideCard } from '../../utilities/guides';
import { useTheme } from '../../utilities/hooks/useTheme';
import { getNewsCard, newsSorts } from '../../utilities/news';

const feedSize = 5;

export function HomePage() {
  const theme = useTheme();
  const styles = getStyles(theme);

  return (
    <Box sx={styles.root}>
      <PageMeta />
      <Feed
        title="News"
        to="/news"
        count={feedSize}
        sortOptions={newsSorts}
        list={api.news.list}
        getKey={(article) => article.slug}
        getCard={getNewsCard}
      />
      <Feed
        title="Guides"
        to="/guides"
        count={feedSize}
        list={api.guides.list}
        getKey={(guide) => guide.id}
        getCard={getGuideCard}
      />
      <Feed
        title="Builds"
        to="/builds"
        count={feedSize}
        list={api.builds.list}
        getKey={(build) => build.id}
        getCard={(build) => ({ build })}
        kind="build"
      />
    </Box>
  );
}

function getStyles(theme) {
  return {
    root: {
      display: 'flex',
      flexDirection: 'column',
      gap: theme.tokens.layout.sectionGap,
    },
  };
}
