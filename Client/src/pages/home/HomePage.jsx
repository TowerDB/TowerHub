import { Box, FormControlLabel, Stack, Switch, Typography } from '@mui/material';
import { useState } from 'react';
import { eternals, itemMechanics, items, itemSlots, postCategories, posts } from './sandboxData';
import { MultiSelectFilter } from '../../components/filters/MultiSelectFilter';
import { SearchFilter } from '../../components/filters/SearchFilter';
import { SelectFilter } from '../../components/filters/SelectFilter';
import { PageMeta } from '../../components/PageMeta';
import { FilterGrid } from '../../components/grids/FilterGrid';
import { useFilters } from '../../utilities/hooks/useFilters';
import { useTheme } from '../../utilities/hooks/useTheme';

const postFilterConfig = {
  search: { initial: '', match: (post, search) => includesText(post.title, search) },
  category: { initial: '', match: (post, category) => !category || post.category === category },
};

// Generic items belong to no eternal.
const genericEternal = 'Generic';

const itemFilterConfig = {
  search: { initial: '', match: (item, search) => includesText(item.name, search) },
  slot: { initial: '', match: (item, slot) => !slot || item.slot === slot },
  eternal: {
    initial: '',
    match: (item, eternal) => !eternal || (item.eternal ?? genericEternal) === eternal,
  },
  mechanics: {
    initial: [],
    match: (item, mechanics) => mechanics.every((mechanic) => item.mechanics.includes(mechanic)),
  },
  status: {
    initial: '',
    match: (item, status) => !status || item.isActive === (status === 'active'),
  },
};

// The columns after the first, which holds each item's icon, name and description.
const itemColumns = [
  { label: 'Slot', getValue: (item) => item.slot },
  { label: 'Eternal', getValue: (item) => item.eternal ?? genericEternal },
  { label: 'Damage', getValue: (item) => item.damage ?? '—' },
  { label: 'Cooldown', getValue: (item) => (item.cooldown === null ? '—' : `${item.cooldown}s`) },
  { label: 'Mechanics', getValue: (item) => item.mechanics.join(', ') || '—' },
  { label: 'Status', getValue: (item) => (item.isActive ? 'In rotation' : 'Out of rotation') },
];

const categoryOptions = toOptions(postCategories);
const slotOptions = toOptions(itemSlots);
const eternalOptions = toOptions([genericEternal, ...eternals.map((eternal) => eternal.name)]);
const statusOptions = [
  { value: '', label: 'All' },
  { value: 'active', label: 'In rotation' },
  { value: 'inactive', label: 'Out of rotation' },
];

// A sandbox for FilterGrid's two variants, with placeholder data, until the home page is designed.
export function HomePage() {
  const theme = useTheme();
  const styles = getStyles(theme);
  const [isLoading, setIsLoading] = useState(false);
  const postFilters = useFilters(postFilterConfig);
  const itemFilters = useFilters(itemFilterConfig);

  return (
    <Stack sx={styles.root}>
      <PageMeta />
      <Box sx={styles.intro}>
        <Typography variant="h1">Sandbox</Typography>
        <FormControlLabel
          label="Show loading"
          control={
            <Switch checked={isLoading} onChange={(event) => setIsLoading(event.target.checked)} />
          }
        />
      </Box>
      <Box component="section">
        <Typography variant="h2" sx={styles.heading}>Card variant</Typography>
        <FilterGrid
          variant="card"
          items={isLoading ? null : posts}
          filters={postFilters}
          isLoading={isLoading}
          loadingLabel="Loading posts"
          getKey={(post) => post.slug}
          getCard={
            (post) => ({
              to: `/news/${post.slug}`,
              imageUrl: post.imageUrl,
              overline: `${post.category} · ${post.date}`,
              title: post.title,
              summary: post.summary,
            })
          }
        >
          <SearchFilter label="Search posts" {...postFilters.bind('search')} />
          <SelectFilter label="Category" options={categoryOptions} {...postFilters.bind('category')} />
        </FilterGrid>
      </Box>
      <Box component="section">
        <Typography variant="h2" sx={styles.heading}>Grid variant</Typography>
        <FilterGrid
          variant="grid"
          items={isLoading ? null : items}
          filters={itemFilters}
          isLoading={isLoading}
          loadingLabel="Loading items"
          pageSize={10}
          getKey={(item) => item.slug}
          getRow={
            (item) => ({
              to: `/items/${item.slug}`,
              imageUrl: item.iconUrl,
              title: item.name,
              subtitle: item.description,
            })
          }
          titleLabel="Item"
          columns={itemColumns}
        >
          <SearchFilter label="Search items" {...itemFilters.bind('search')} />
          <SelectFilter label="Slot" options={slotOptions} {...itemFilters.bind('slot')} />
          <SelectFilter label="Eternal" options={eternalOptions} {...itemFilters.bind('eternal')} />
          <MultiSelectFilter label="Mechanics" options={itemMechanics} {...itemFilters.bind('mechanics')} />
          <SelectFilter label="Status" options={statusOptions} {...itemFilters.bind('status')} />
        </FilterGrid>
      </Box>
    </Stack>
  );
}

function includesText(text, search) {
  return text.toLowerCase().includes(search.trim().toLowerCase());
}

// Options for a SelectFilter, after one for All.
function toOptions(values) {
  return [{ value: '', label: 'All' }, ...values.map((value) => ({ value, label: value }))];
}

function getStyles(theme) {
  return {
    root: {
      gap: theme.tokens.layout.sectionGap,
    },
    intro: {
      display: 'flex',
      flexWrap: 'wrap',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 2,
    },
    heading: {
      mb: { xs: 2, md: 3 },
    },
  };
}
