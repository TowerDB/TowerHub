import { CreateButton } from '../../components/buttons/CreateButton';
import { MultiSelectFilter } from '../../components/filters/MultiSelectFilter';
import { SelectFilter } from '../../components/filters/SelectFilter';
import { FilterGrid } from '../../components/grids/FilterGrid';
import { api } from '../../utilities/api';
import { buildTags } from '../../utilities/builds';
import { useAppContext } from '../../utilities/hooks/useAppContext';
import { useCurrentUser } from '../../utilities/hooks/useCurrentUser';
import { useFilters } from '../../utilities/hooks/useFilters';
import { useSortParam } from '../../utilities/hooks/useSortParam';
import { sortOptions } from '../../utilities/sort';
import { SectionHubPage } from '../hubs/SectionHubPage';

// The server filters the builds, so no filter has a match of its own.
const filterConfig = {
  search: { initial: '' },
  tags: { initial: [] },
  eternal: { initial: '' },
};

export function BuildsPage() {
  const { eternals } = useAppContext();
  const { user } = useCurrentUser();
  const [sort, setSort] = useSortParam(sortOptions);
  const filters = useFilters(filterConfig, {
    pageSize: 9,
    load: (query, signal) => api.builds.list({ ...query, sort }, signal),
    key: sort,
  });
  const eternalOptions = (eternals ?? []).map((eternal) => (
    { value: eternal.slug, label: eternal.name }
  ));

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
        getKey={(build) => build.id}
        getCard={(build) => ({ build })}
        kind="build"
      >
        <MultiSelectFilter label="Tags" options={buildTags} {...filters.bind('tags')} />
        <SelectFilter label="Eternal" options={eternalOptions} {...filters.bind('eternal')} />
      </FilterGrid>
    </SectionHubPage>
  );
}
