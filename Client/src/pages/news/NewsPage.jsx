import { Box, Typography } from '@mui/material';
import { SelectFilter } from '../../components/filters/SelectFilter';
import { FilterGrid } from '../../components/grids/FilterGrid';
import { PageMeta } from '../../components/layout/PageMeta';
import { api } from '../../utilities/api';
import { useFilters } from '../../utilities/hooks/useFilters';
import { useSortParam } from '../../utilities/hooks/useSortParam';
import { categories, getNewsCard, newsSorts } from '../../utilities/news';

const categoryOptions = Object.entries(categories).map(([value, label]) => ({ value, label }));

// The server filters the news, so neither filter has a match of its own.
const filterConfig = {
  search: { initial: '' },
  category: { initial: '', searchParam: 'category' },
};

export function NewsPage() {
  const styles = getStyles();
  const [sort, setSort] = useSortParam(newsSorts);
  const filters = useFilters(filterConfig, {
    pageSize: 9,
    load: (query, signal) => api.news.list({ ...query, sort }, signal),
    key: sort,
  });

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
        sort={{ options: newsSorts, value: sort, onChange: setSort }}
        loadingLabel="Loading news"
        getKey={(article) => article.slug}
        getCard={getNewsCard}
      >
        <SelectFilter
          label="Category"
          options={categoryOptions}
          {...filters.bind('category')}
        />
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
