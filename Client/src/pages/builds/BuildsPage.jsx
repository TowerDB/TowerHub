import { Box, Typography } from '@mui/material';
import { CreateButton } from '../../components/buttons/CreateButton';
import { MultiSelectFilter } from '../../components/filters/MultiSelectFilter';
import { SelectFilter } from '../../components/filters/SelectFilter';
import { FilterGrid } from '../../components/grids/FilterGrid';
import { PageMeta } from '../../components/layout/PageMeta';
import { api } from '../../utilities/api';
import { buildTags } from '../../utilities/builds';
import { useAppContext } from '../../utilities/hooks/useAppContext';
import { useCurrentUser } from '../../utilities/hooks/useCurrentUser';
import { useFilters } from '../../utilities/hooks/useFilters';
import { useSortParam } from '../../utilities/hooks/useSortParam';
import { sortOptions } from '../../utilities/sort';

// The server filters the builds, so no filter has a match of its own.
const filterConfig = {
  search: { initial: '' },
  tags: { initial: [] },
  eternal: { initial: '' },
};

export function BuildsPage() {
  const styles = getStyles();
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
    <Box component="section" aria-labelledby="builds-heading">
      <PageMeta
        title="Builds"
        description="Loadouts for Arkheron made by the community, with the items as they were in the patch each was made for."
      />
      <Box sx={styles.header}>
        <Typography variant="h1" id="builds-heading">Builds</Typography>
        {user && !user.isBanned && <CreateButton to="/builds/new" label="New build" usernameHint="publish a build" />}
      </Box>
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
    </Box>
  );
}

function getStyles() {
  return {
    header: {
      display: 'flex',
      flexWrap: 'wrap',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 2,
      mb: { xs: 2, md: 3 },
    },
  };
}
