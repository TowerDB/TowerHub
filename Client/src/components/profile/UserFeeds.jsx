import { Box } from '@mui/material';
import { api } from '../../utilities/api/api';
import { getGuideCard } from '../../utilities/content/guides';
import { sortOptions } from '../../utilities/content/sort';
import { Feed } from '../feed/Feed';

const latestOnly = sortOptions.filter((option) => option.value === 'latest');

export function UserFeeds({ username, isMine = false }) {
  const styles = getStyles();
  const author = encodeURIComponent(username);

  return (
    <Box sx={styles.root}>
      <Feed
        title={isMine ? 'My Guides' : `Guides by ${username}`}
        to={`/guides?author=${author}`}
        sortOptions={latestOnly}
        loadingLabel="Loading guides"
        list={(query, signal) => api.guides.list({ ...query, author: username }, signal)}
        getKey={(guide) => guide.id}
        getCard={getGuideCard}
      />
      <Feed
        title={isMine ? 'My Builds' : `Builds by ${username}`}
        to={`/builds?author=${author}`}
        sortOptions={latestOnly}
        loadingLabel="Loading builds"
        list={(query, signal) => api.builds.list({ ...query, author: username }, signal)}
        getKey={(build) => build.id}
        getCard={(build) => ({ build })}
        kind="build"
      />
      {
        isMine && (
          <Feed
            title="My Drafts"
            sortOptions={latestOnly}
            list={async (query, signal) => ({
              items: (await api.guides.drafts(signal)).slice(0, query.pageSize),
            })}
            getKey={(guide) => guide.id}
            getCard={(guide) => getGuideCard(guide, true)}
          />
        )
      }
    </Box>
  );
}

function getStyles() {
  return {
    // Spaced like the home page's feeds. Each ends in its View all link, which adds space too.
    root: {
      display: 'flex',
      flexDirection: 'column',
      py: { xs: 1.5, md: 2.5 },
      gap: { xs: 1.5, md: 2.5 },
    },
  };
}
