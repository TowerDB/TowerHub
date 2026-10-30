import { CreateButton } from '../../components/buttons/CreateButton';
import { SelectFilter } from '../../components/filters/SelectFilter';
import { FilterGrid } from '../../components/grids/FilterGrid';
import { api } from '../../utilities/api/api';
import { useCurrentUser } from '../../utilities/hooks/useCurrentUser';
import { useFilters } from '../../utilities/hooks/useFilters';
import { useSortParam } from '../../utilities/hooks/useSortParam';
import { categories, getNewsCard, newsSorts } from '../../utilities/content/news';
import { isAdmin } from '../../utilities/content/permissions';
import { SectionHubPage } from '../hubs/SectionHubPage';

const categoryOptions = Object.entries(categories).map(([value, label]) => ({ value, label }));

// The server filters the news, so neither filter has a match of its own.
const filterConfig = {
  search: { initial: '' },
  category: { initial: '' },
};

export function NewsPage() {
  const { user } = useCurrentUser();
  const [sort, setSort] = useSortParam(newsSorts);
  const filters = useFilters(filterConfig, {
    pageSize: 9,
    load: (query, signal) => api.news.list({ ...query, sort }, signal),
    key: sort,
  });

  return (
    <SectionHubPage
      title="News"
      description="Arkheron's latest patch notes and announcements, and news from TowerHub."
      actions={isAdmin(user) && <CreateButton to="/news/new" label="New post" />}
    >
      <FilterGrid
        variant="card"
        filters={filters}
        search={{ label: 'Search news', ...filters.bind('search') }}
        sort={{ options: newsSorts, value: sort, onChange: setSort }}
        loadingLabel="Loading news"
        display={{ getKey: (article) => article.slug, getCard: getNewsCard }}
      >
        <SelectFilter
          label="Category"
          options={categoryOptions}
          {...filters.bind('category')}
        />
      </FilterGrid>
    </SectionHubPage>
  );
}
