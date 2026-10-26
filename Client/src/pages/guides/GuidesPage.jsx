import { Box, Typography } from '@mui/material';
import { useEffect } from 'react';
import { useSearchParams } from 'react-router';
import { CreateButton } from '../../components/buttons/CreateButton';
import { SelectFilter } from '../../components/filters/SelectFilter';
import { FilterGrid } from '../../components/grids/FilterGrid';
import { PageMeta } from '../../components/layout/PageMeta';
import { api } from '../../utilities/api';
import { canWriteGuides, getGuideCard } from '../../utilities/guides';
import { useApi } from '../../utilities/hooks/useApi';
import { useCurrentUser } from '../../utilities/hooks/useCurrentUser';
import { useFilters } from '../../utilities/hooks/useFilters';
import { useSortParam } from '../../utilities/hooks/useSortParam';
import { sortOptions } from '../../utilities/sort';

const pageSize = 9;

// The category of a guide that isn't about one eternal.
const generalCategory = 'General';
const eternalCategory = 'Eternal';

// TODO: Guide pagination and filtering should happen server side
const filterConfig = {
  search: {
    initial: '',
    match: (guide, search) => guide.title.toLowerCase().includes(search.trim().toLowerCase()),
  },
  category: {
    initial: '',
    match: (guide, category) => !category
      || (category === eternalCategory ? Boolean(guide.eternal) : getCategory(guide) === category),
  },
  author: {
    initial: '',
    match: (guide, author) => !author || guide.author === author,
  },
};

export function GuidesPage() {
  const styles = getStyles();
  const [sort, setSort] = useSortParam(sortOptions);
  const [searchParams, setSearchParams] = useSearchParams();
  const categoryParam = searchParams.get('category') ?? '';
  const { data, isLoading } = useApi(
    (signal) => api.guides.list({ sort, pageSize }, signal),
    sort,
  );
  const guides = data?.items;
  const { user } = useCurrentUser();
  const filters = useFilters(filterConfig);
  const { setValue: setFilterValue } = filters;
  const categoryOptions = toOptions(guides?.map(getCategory));
  const authorOptions = toOptions(guides?.map((guide) => guide.author));

  useEffect(() => {
    setFilterValue('category', categoryParam);
  }, [categoryParam, setFilterValue]);

  function changeCategory(category) {
    filters.setValue('category', category);
    setSearchParams((current) => {
      const next = new URLSearchParams(current);
      if (category) {
        next.set('category', category);
      }
      else {
        next.delete('category');
      }
      return next;
    }, { replace: true });
  }

  return (
    <Box component="section" aria-labelledby="guides-heading">
      <PageMeta
        title="Guides"
        description="Guides to Arkheron and its eternals, written by TowerHub's creators."
      />
      <Box sx={styles.header}>
        <Typography variant="h1" id="guides-heading">Guides</Typography>
        {canWriteGuides(user) && <CreateButton to="/guides/new" label="New guide" usernameHint="write a guide" />}
      </Box>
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
          onChange={changeCategory}
        />
        <SelectFilter label="Author" options={authorOptions} {...filters.bind('author')} />
      </FilterGrid>
    </Box>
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
