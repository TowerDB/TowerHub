import { CreateButton } from '../../components/buttons/CreateButton';
import { AutocompleteFilter } from '../../components/filters/AutocompleteFilter';
import { MultiSelectFilter } from '../../components/filters/MultiSelectFilter';
import { SelectFilter } from '../../components/filters/SelectFilter';
import { FilterGrid } from '../../components/grids/FilterGrid';
import { api } from '../../utilities/api/api';
import { buildTags, getTagLabel } from '../../utilities/game/builds';
import { getEternalOptions } from '../../utilities/game/eternals';
import { getItemOptions } from '../../utilities/game/items';
import { useAppContext } from '../../utilities/hooks/useAppContext';
import { useCurrentUser } from '../../utilities/hooks/useCurrentUser';
import { useFilters } from '../../utilities/hooks/useFilters';
import { useSortParam } from '../../utilities/hooks/useSortParam';
import { sortOptions } from '../../utilities/content/sort';
import { SectionHubPage } from '../hubs/SectionHubPage';

// The server filters the builds, so no filter has a match of its own.
const filterConfig = {
  search: { initial: '' },
  tags: { initial: [] },
  eternal: { initial: '' },
  item: { initial: '' },
  author: { initial: '' },
};

export function BuildsPage() {
  const { eternals, items } = useAppContext();
  const { user } = useCurrentUser();
  const [sort, setSort] = useSortParam(sortOptions);
  const filters = useFilters(filterConfig, {
    pageSize: 9,
    load: (query, signal) => api.builds.list({ ...query, sort }, signal),
    key: sort,
  });

  return (
    <SectionHubPage
      title="Shattered Builds"
      description="Custom builds created by members of the community."
      actions={
        user && !user.isBanned && <CreateButton to="/builds/new" label="New build" usernameHint="publish a build" />
      }
    >
      <FilterGrid
        variant="card"
        filters={filters}
        search={{ label: 'Search builds', ...filters.bind('search') }}
        sort={{ options: sortOptions, value: sort, onChange: setSort }}
        loadingLabel="Loading builds"
        display={{ getKey: (build) => build.id, getCard: (build) => ({ build }), kind: 'build' }}
      >
        <SelectFilter label="Eternal" options={getEternalOptions(eternals)} {...filters.bind('eternal')} />
        <SelectFilter label="Item" options={getItemOptions(items)} {...filters.bind('item')} />
        <AutocompleteFilter label="Author" search={api.builds.authors} {...filters.bind('author')} />
        <MultiSelectFilter label="Tags" options={buildTags} getOptionLabel={getTagLabel} {...filters.bind('tags')} />
      </FilterGrid>
    </SectionHubPage>
  );
}
