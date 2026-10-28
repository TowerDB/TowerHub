import { CreateButton } from '../../components/buttons/CreateButton';
import { SelectFilter } from '../../components/filters/SelectFilter';
import { FilterGrid } from '../../components/grids/FilterGrid';
import { api } from '../../utilities/api';
import { canWriteGuides, getGuideCard } from '../../utilities/guides';
import { useApi } from '../../utilities/hooks/useApi';
import { useCurrentUser } from '../../utilities/hooks/useCurrentUser';
import { useFilters } from '../../utilities/hooks/useFilters';
import { useSortParam } from '../../utilities/hooks/useSortParam';
import { sortOptions } from '../../utilities/sort';
import { SectionHubPage } from '../hubs/SectionHubPage';

const pageSize = 9;

// The category of a guide that isn't about one eternal.
const generalCategory = 'General';
const eternalCategory = 'Eternal';

const filterConfig = {
  search: {
    initial: '',
    match: (guide, search) => guide.title.toLowerCase().includes(search.trim().toLowerCase()),
  },
  category: {
    initial: '',
    searchParam: 'category',
    match: (guide, category) => !category
      || (category === eternalCategory ? Boolean(guide.eternal) : getCategory(guide) === category),
  },
  author: {
    initial: '',
    match: (guide, author) => !author || guide.author === author,
  },
};

export function GuidesPage() {
  const [sort, setSort] = useSortParam(sortOptions);
  const { data, isLoading } = useApi(
    (signal) => api.guides.list({ sort, pageSize }, signal),
    sort,
  );
  const guides = data?.items;
  const { user } = useCurrentUser();
  const filters = useFilters(filterConfig);
  const categoryOptions = toOptions(guides?.map(getCategory));
  const authorOptions = toOptions(guides?.map((guide) => guide.author));

  return (
    <SectionHubPage
      title="Guides"
      description="Guides to Arkheron and its eternals, written by TowerHub's creators."
      actions={
        canWriteGuides(user) && <CreateButton to="/guides/new" label="New guide" usernameHint="write a guide" />
      }
    >
      <FilterGrid
        variant="card"
        items={guides}
        filters={filters}
        search={{ label: 'Search guides', ...filters.bind('search') }}
        sort={{ options: sortOptions, value: sort, onChange: setSort }}
        isLoading={isLoading}
        loadingLabel="Loading guides"
        getKey={(guide) => guide.id}
        getCard={getGuideCard}
      >
        <SelectFilter
          label="Category"
          options={[
            ...categoryOptions.filter((option) => option.value === generalCategory),
            { value: eternalCategory, label: 'Eternal Guides' },
            ...categoryOptions.filter((option) => option.value !== generalCategory),
          ]}
          {...filters.bind('category')}
        />
        <SelectFilter label="Author" options={authorOptions} {...filters.bind('author')} />
      </FilterGrid>
    </SectionHubPage>
  );
}

function getCategory(guide) {
  return guide.eternal?.name ?? generalCategory;
}

// Options for a SelectFilter: each value the guides have, once and in alphabetical order.
function toOptions(values = []) {
  const unique = [...new Set(values)].sort((first, second) => first.localeCompare(second));
  return unique.map((value) => ({ value, label: value }));
}
