import { Box, Typography } from '@mui/material';
import { SelectFilter } from '../../components/filters/SelectFilter';
import { FilterGrid } from '../../components/grids/FilterGrid';
import { PageMeta } from '../../components/PageMeta';
import { api } from '../../utilities/api';
import { formatDate } from '../../utilities/date';
import { useFilters } from '../../utilities/hooks/useFilters';
import { categories } from '../../utilities/news';

const categoryOptions = [
  { value: '', label: 'All' },
  ...Object.entries(categories).map(([value, label]) => ({ value, label })),
];

// The server filters the news, so neither filter has a match of its own.
const filterConfig = {
  search: { initial: '' },
  category: { initial: '' },
};

const newsSource = { pageSize: 9, load: api.news.list };

export function NewsPage() {
  const styles = getStyles();
  const filters = useFilters(filterConfig, newsSource);

  return (
    <Box component="section" aria-labelledby="news-heading">
      <PageMeta
        title="News"
        description="Arkheron's latest patch notes and announcements, and news from TowerHub."
      />
      <Typography variant="h1" id="news-heading" sx={styles.heading}>News</Typography>
      <FilterGrid
        variant="card"
        filters={filters}
        search={{ label: 'Search news', ...filters.bind('search') }}
        loadingLabel="Loading news"
        getKey={(article) => article.slug}
        getCard={
          (article) => ({
            to: `/news/${article.slug}`,
            imageUrl: article.imageUrl,
            overline: `${categories[article.category]} - ${formatDate(article.publishedAt)}`,
            title: article.title,
            summary: article.summary,
          })
        }
      >
        <SelectFilter label="Category" options={categoryOptions} {...filters.bind('category')} />
      </FilterGrid>
    </Box>
  );
}

function getStyles() {
  return {
    heading: {
      mb: { xs: 2, md: 3 },
    },
  };
}
