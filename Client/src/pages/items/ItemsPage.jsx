import { Box, Typography } from '@mui/material';
import { MechanicChip } from '../../components/abilities/MechanicChip';
import { MultiSelectFilter } from '../../components/filters/MultiSelectFilter';
import { SelectFilter } from '../../components/filters/SelectFilter';
import { FilterGrid } from '../../components/grids/FilterGrid';
import { PageMeta } from '../../components/PageMeta';
import { useAppContext } from '../../utilities/hooks/useAppContext';
import { useFilters } from '../../utilities/hooks/useFilters';
import { useTheme } from '../../utilities/hooks/useTheme';
import { getItemIcon } from '../../utilities/gameArt';
import { getMechanics } from '../../utilities/mechanics';

const filterConfig = {
  search: {
    initial: '',
    match: (item, search) => item.name.toLowerCase().includes(search.trim().toLowerCase()),
  },
  slot: {
    initial: '',
    match: (item, slot) => !slot || item.slot === slot,
  },
  eternal: {
    initial: '',
    match: (item, eternalSlug) => !eternalSlug || item.eternalSlug === eternalSlug,
  },
  mechanics: {
    initial: [],
    // An item must have every mechanic chosen.
    match: (item, chosen) => {
      const names = getMechanics(item).map((mechanic) => mechanic.name);
      return chosen.every((name) => names.includes(name));
    },
  },
};

export function ItemsPage() {
  const theme = useTheme();
  const styles = getStyles();
  const { items, eternals, isLoading } = useAppContext();
  const filters = useFilters(filterConfig);
  const eternalNames = new Map(eternals?.map((eternal) => [eternal.slug, eternal.name]));
  const itemSlots = [...new Set(items?.map((item) => item.slot))];
  const mechanicNames = [
    ...new Set(items?.flatMap(getMechanics).map((mechanic) => mechanic.name)),
  ].sort((first, second) => first.localeCompare(second));
  const slotOptions = [
    { value: '', label: 'All' },
    ...itemSlots.map((slot) => ({ value: slot, label: slot })),
  ];
  const eternalOptions = [
    { value: '', label: 'All' },
    ...[...eternalNames].map(([value, label]) => ({ value, label })),
  ];

  return (
    <Box component="section" aria-labelledby="items-heading">
      <PageMeta
        title="Items"
        description="Every item in Arkheron, with their lore, abilities and changes in each patch."
      />
      <Typography variant="h1" id="items-heading" sx={styles.heading}>Items</Typography>
      <FilterGrid
        variant="list"
        items={items}
        filters={filters}
        search={{ label: 'Search items', ...filters.bind('search') }}
        isLoading={isLoading}
        loadingLabel="Loading items"
        titleLabel="Item"
        getKey={(item) => item.slug}
        getRow={
          (item) => ({
            to: `/items/${item.slug}`,
            imageUrl: getItemIcon(item.slug),
            title: item.name,
          })
        }
        columns={[
          { label: 'Slot', width: theme.spacing(13), getValue: (item) => item.slot },
          { label: 'Eternal', width: theme.spacing(16), getValue: (item) => eternalNames.get(item.eternalSlug) ?? 'None' },
          {
            label: 'Mechanics',
            width: `minmax(${theme.spacing(20)}, 1fr)`,
            getValue: (item) => (
              <Box component="ul" sx={styles.mechanics}>
                {
                  getMechanics(item).map((mechanic) => (
                    <MechanicChip key={mechanic.name} mechanic={mechanic} />
                  ))
                }
              </Box>
            ),
          },
        ]}
      >
        <SelectFilter label="Slot" options={slotOptions} {...filters.bind('slot')} />
        <SelectFilter label="Eternal" options={eternalOptions} {...filters.bind('eternal')} />
        <MultiSelectFilter label="Mechanics" options={mechanicNames} {...filters.bind('mechanics')} />
      </FilterGrid>
    </Box>
  );
}

function getStyles() {
  return {
    heading: {
      mb: { xs: 2, md: 3 },
    },
    mechanics: {
      display: 'flex',
      flexWrap: 'wrap',
      gap: 0.5,
      m: 0,
      p: 0,
      listStyle: 'none',
    },
  };
}
