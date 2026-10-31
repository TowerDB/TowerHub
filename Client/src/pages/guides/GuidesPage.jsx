import { CreateButton } from '../../components/buttons/CreateButton';
import { AutocompleteFilter } from '../../components/filters/AutocompleteFilter';
import { SelectFilter } from '../../components/filters/SelectFilter';
import { FilterGrid } from '../../components/grids/FilterGrid';
import { api } from '../../utilities/api/api';
import { getGuideCard } from '../../utilities/content/guides';
import { useCurrentUser } from '../../utilities/hooks/useCurrentUser';
import { useFilters } from '../../utilities/hooks/useFilters';
import { useSortParam } from '../../utilities/hooks/useSortParam';
import { sortOptions } from '../../utilities/content/sort';
import { SectionHubPage } from '../hubs/SectionHubPage';
import { guideCategories } from './templates/guideTemplates';

// The address and API take a category in lowercase.
const categoryOptions = guideCategories.map(({ value, label }) => ({
  value: value.toLowerCase(),
  label,
}));

// The server filters the guides, so no filter has a match of its own.
const filterConfig = {
  search: { initial: '' },
  category: { initial: '' },
  author: { initial: '' },
};

export function GuidesPage() {
  const { user } = useCurrentUser();
  const [sort, setSort] = useSortParam(sortOptions);
  const filters = useFilters(filterConfig, {
    pageSize: 9,
    load: (query, signal) => api.guides.list({ ...query, sort }, signal),
    key: sort,
  });

  return (
    <SectionHubPage
      title="Guides"
      description="Guides to Arkheron and its eternals, from TowerHub and its community."
      actions={
        user && !user.isBanned && <CreateButton to="/guides/new" label="New guide" usernameHint="write a guide" />
      }
    >
      <FilterGrid
        variant="card"
        filters={filters}
        search={{ label: 'Search guides', ...filters.bind('search') }}
        sort={{ options: sortOptions, value: sort, onChange: setSort }}
        loadingLabel="Loading guides"
        display={{ getKey: (guide) => guide.id, getCard: getGuideCard }}
      >
        <SelectFilter label="Category" options={categoryOptions} {...filters.bind('category')} />
        <AutocompleteFilter label="Author" search={api.guides.authors} {...filters.bind('author')} />
      </FilterGrid>
    </SectionHubPage>
  );
}
