import { Box, Typography } from '@mui/material';
import { CreateButton } from '../../components/CreateButton';
import { SelectFilter } from '../../components/filters/SelectFilter';
import { FilterGrid } from '../../components/grids/FilterGrid';
import { PageMeta } from '../../components/PageMeta';
import { api } from '../../utilities/api';
import { formatDate } from '../../utilities/date';
import { getCardArt } from '../../utilities/gameArt';
import { canWriteGuides } from '../../utilities/guides';
import { useApi } from '../../utilities/hooks/useApi';
import { useCurrentUser } from '../../utilities/hooks/useCurrentUser';
import { useFilters } from '../../utilities/hooks/useFilters';

const pageSize = 9;

// The category of a guide that isn't about one eternal.
const generalCategory = 'General';

// TODO: Guide pagination and filtering should happen server side
const filterConfig = {
  search: {
    initial: '',
    match: (guide, search) => guide.title.toLowerCase().includes(search.trim().toLowerCase()),
  },
  category: {
    initial: '',
    match: (guide, category) => !category || getCategory(guide) === category,
  },
  author: {
    initial: '',
    match: (guide, author) => !author || guide.author === author,
  },
};

export function GuidesPage() {
  const styles = getStyles();
  const { data: guides, isLoading } = useApi((signal) => api.guides.list(pageSize, signal));
  const { user } = useCurrentUser();
  const filters = useFilters(filterConfig);
  const categoryOptions = toOptions(guides?.map(getCategory));
  const authorOptions = toOptions(guides?.map((guide) => guide.author));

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
        isLoading={isLoading}
        loadingLabel="Loading guides"
        getKey={(guide) => guide.id}
        getCard={
          (guide) => ({
            to: `/guides/${guide.id}`,
            imageUrl: guide.eternal && getCardArt(guide.eternal.slug),
            overline: `${guide.author} - ${formatDate(guide.publishedAt)}`,
            title: guide.title,
            summary: guide.summary,
          })
        }
      >
        <SelectFilter label="Category" options={categoryOptions} {...filters.bind('category')} />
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
